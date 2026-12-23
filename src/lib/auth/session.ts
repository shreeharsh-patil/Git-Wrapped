import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "gw_session";
export const STATE_COOKIE = "gw_oauth_state";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export interface Session {
  token: string;
  login: string;
  createdAt: number;
}

function key(): Buffer | null {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) return null;
  return crypto.createHash("sha256").update(secret).digest();
}

export function authConfigured(): boolean {
  return Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET && key());
}

export function encryptionAvailable(): boolean {
  return key() !== null;
}

export function encryptSession(session: Session): string | null {
  const secret = key();
  if (!secret) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", secret, iv);
  cipher.setAAD(Buffer.from("gw.session.v1"));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(session), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

export function decryptSession(payload: string): Session | null {
  const secret = key();
  if (!secret) return null;
  try {
    const raw = Buffer.from(payload, "base64url");
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const encrypted = raw.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", secret, iv);
    decipher.setAAD(Buffer.from("gw.session.v1"));
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
    const parsed = JSON.parse(decrypted) as Session;
    if (!parsed.token || !parsed.login || !parsed.createdAt) return null;
    if (Date.now() - parsed.createdAt > SESSION_TTL_SECONDS * 1000) return null;
    return parsed;
  } catch {
    return null;
  }
}

function secureCookie(): boolean {
  return process.env.NODE_ENV === "production";
}

export async function readSession(): Promise<Session | null> {
  if (!encryptionAvailable()) return null;
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  return decryptSession(raw);
}

export async function writeSession(session: Session): Promise<void> {
  const encrypted = encryptSession(session);
  if (!encrypted) return;
  const store = await cookies();
  store.set(SESSION_COOKIE, encrypted, {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookie(),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(STATE_COOKIE);
}

export async function writeOAuthState(value: string): Promise<void> {
  const store = await cookies();
  store.set(STATE_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookie(),
    path: "/",
    maxAge: 600,
  });
}

export async function readOAuthState(): Promise<string | null> {
  const store = await cookies();
  return store.get(STATE_COOKIE)?.value ?? null;
}
