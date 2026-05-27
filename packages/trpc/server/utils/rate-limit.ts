import { Redis } from "ioredis";

const REDIS_URL = process.env.REDIS_URL;
const redis = REDIS_URL
  ? new Redis(REDIS_URL, {
      maxRetriesPerRequest: 3,
      retryStrategy(times: number) {
        if (times > 3) return null; // stop retrying
        return Math.min(times * 50, 2000);
      },
    })
  : null;

if (redis) {
  redis.on("error", (err: any) => {
    console.error("Redis rate limiter connection error:", err);
  });
}

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

const memoryBuckets = new Map<string, RateLimitBucket>();

export async function checkRateLimit(
  key: string,
  limit = 100,
  windowMs = 60_000,
): Promise<{ allowed: boolean; remaining: number }> {
  const now = Date.now();

  if (redis && redis.status === "ready") {
    try {
      // Sliding window using Redis INCR + PEXPIRE
      const currentCount = await redis.incr(key);

      if (currentCount === 1) {
        // Set expiry only on first increment
        await redis.pexpire(key, windowMs);
      }

      if (currentCount > limit) {
        return { allowed: false, remaining: 0 };
      }

      return { allowed: true, remaining: limit - currentCount };
    } catch (err: any) {
      console.error("Redis rate limit check failed, falling back to memory:", err);
      // Fall through to memory
    }
  }

  // Fallback to in-memory implementation
  const bucket = memoryBuckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }

  if (bucket.count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  bucket.count += 1;
  return { allowed: true, remaining: limit - bucket.count };
}
