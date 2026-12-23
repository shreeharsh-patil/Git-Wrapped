type Level = "info" | "warn" | "error";

const SECRET_KEYS = /token|secret|authorization|cookie|password/i;

function redact(value: unknown, depth = 0): unknown {
  if (depth > 3) return "[deep]";
  if (value instanceof Error) {
    return { name: value.name, message: value.message };
  }
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => redact(item, depth + 1));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
        key,
        SECRET_KEYS.test(key) ? "[redacted]" : redact(entry, depth + 1),
      ]),
    );
  }
  return value;
}

export function log(level: Level, event: string, context: Record<string, unknown> = {}): void {
  const payload = {
    level,
    event,
    time: new Date().toISOString(),
    ...(redact(context) as Record<string, unknown>),
  };
  const line = JSON.stringify(payload);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

export function logError(event: string, error: unknown, context: Record<string, unknown> = {}): void {
  log("error", event, {
    ...context,
    error: error instanceof Error ? { name: error.name, message: error.message, stack: error.stack?.split("\n").slice(0, 4) } : error,
  });
}
