import { Landing } from "@/components/landing/landing";
import { authConfigured } from "@/lib/auth/session";
import { maxYear } from "@/lib/site";

export const dynamic = "force-dynamic";

const AUTH_NOTICES: Record<string, string> = {
  invalid_state: "That sign-in expired before it finished. Please try again.",
  failed: "GitHub sign-in didn't go through. Please try again.",
  unconfigured: "Sign-in isn't set up on this site. Public passports work without it.",
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { auth } = await searchParams;
  const notice = typeof auth === "string" && Object.hasOwn(AUTH_NOTICES, auth) ? AUTH_NOTICES[auth] : undefined;
  return <Landing authEnabled={authConfigured()} authNotice={notice} initialYear={maxYear()} />;
}
