import { AppError } from "./api-handler";

type RateLimitRecord = {
  count: number;
  resetAt: number;
};

// In-memory rate limit store (sliding/fixed window per IP/key)
const rateLimitStore = new Map<string, RateLimitRecord>();

// Cleanup stale records every 5 minutes
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of rateLimitStore.entries()) {
      if (record.resetAt <= now) {
        rateLimitStore.delete(key);
      }
    }
  }, 5 * 60 * 1000);
}

/**
 * Enforce rate limits per key (e.g. client IP or User ID).
 * Throws AppError with status 429 if limit is exceeded.
 */
export function checkRateLimit(key: string, limit = 60, windowMs = 60000): void {
  const now = Date.now();
  const existing = rateLimitStore.get(key);

  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(key, {
      count: 1,
      resetAt: now + windowMs,
    });
    return;
  }

  if (existing.count >= limit) {
    const retryAfter = Math.ceil((existing.resetAt - now) / 1000);
    throw new AppError(
      `Too many requests. Please try again in ${retryAfter} seconds.`,
      429,
      "RATE_LIMIT_EXCEEDED",
      { retryAfter }
    );
  }

  existing.count += 1;
}

export const rateLimiter = {
  check: (key: string, limit = 60, windowMs = 60000): { allowed: boolean; retryAfter?: number } => {
    try {
      checkRateLimit(key, limit, windowMs);
      return { allowed: true };
    } catch (err: any) {
      return { allowed: false, retryAfter: err.details?.retryAfter || 60 };
    }
  },
};
