import { RateLimitError } from "@/lib/github/errors";

type Bucket = { hits: number[] };

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
  now?: () => number;
}

/**
 * In-process sliding window limiter. Serverless deployments should pair this
 * with an edge/platform limiter; it still protects a single instance from
 * accidental request storms and is the correct behavior for self-hosting.
 */
export class RateLimiter {
  private buckets = new Map<string, Bucket>();
  private readonly limit: number;
  private readonly windowMs: number;
  private readonly now: () => number;
  private lastSweep = 0;

  constructor(options: RateLimitOptions) {
    this.limit = options.limit;
    this.windowMs = options.windowMs;
    this.now = options.now ?? Date.now;
  }

  check(key: string): { allowed: boolean; remaining: number; retryAfter: number } {
    const now = this.now();
    this.sweep(now);
    const bucket = this.buckets.get(key) ?? { hits: [] };
    bucket.hits = bucket.hits.filter((time) => now - time < this.windowMs);

    if (bucket.hits.length >= this.limit) {
      const oldest = bucket.hits[0] ?? now;
      const retryAfter = Math.max(1, Math.ceil((this.windowMs - (now - oldest)) / 1000));
      this.buckets.set(key, bucket);
      return { allowed: false, remaining: 0, retryAfter };
    }

    bucket.hits.push(now);
    this.buckets.set(key, bucket);
    return { allowed: true, remaining: this.limit - bucket.hits.length, retryAfter: 0 };
  }

  private sweep(now: number) {
    if (now - this.lastSweep < this.windowMs) return;
    this.lastSweep = now;
    for (const [key, bucket] of this.buckets) {
      if (bucket.hits.every((time) => now - time >= this.windowMs)) {
        this.buckets.delete(key);
      }
    }
  }
}

const globalForLimits = globalThis as unknown as {
  __wrappedLimiter?: RateLimiter;
};

export function apiLimiter(): RateLimiter {
  if (!globalForLimits.__wrappedLimiter) {
    globalForLimits.__wrappedLimiter = new RateLimiter({ limit: 40, windowMs: 60_000 });
  }
  return globalForLimits.__wrappedLimiter;
}

export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "local";
}

export function enforceRateLimit(request: Request): void {
  const result = apiLimiter().check(clientKey(request));
  if (!result.allowed) {
    throw new RateLimitError(result.retryAfter);
  }
}
