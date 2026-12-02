/**
 * Rate limiter en memoria basado en ventana deslizante para proteger endpoints de autenticación.
 */

interface RateLimitEntry {
  timestamps: number[];
}

const globalForRateLimit = globalThis as unknown as {
  __pioRateLimitStore?: Map<string, RateLimitEntry>;
  __pioLastCleanup?: number;
};

const store =
  globalForRateLimit.__pioRateLimitStore || new Map<string, RateLimitEntry>();
globalForRateLimit.__pioRateLimitStore = store;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim() || "unknown";
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }
  return "unknown";
}

export function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;

  // Limpieza periódica cada 5 minutos para evitar fugas de memoria
  const lastCleanup = globalForRateLimit.__pioLastCleanup || 0;
  if (now - lastCleanup > 5 * 60 * 1000) {
    for (const [k, v] of store.entries()) {
      const valid = v.timestamps.filter((t) => t > windowStart);
      if (valid.length === 0) {
        store.delete(k);
      } else {
        v.timestamps = valid;
      }
    }
    globalForRateLimit.__pioLastCleanup = now;
  }

  const entry = store.get(key) || { timestamps: [] };
  const recent = entry.timestamps.filter((t) => t > windowStart);

  if (recent.length >= maxAttempts) {
    const oldest = recent[0];
    const retryAfterMs = Math.max(1000, oldest + windowMs - now);
    store.set(key, { timestamps: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  recent.push(now);
  store.set(key, { timestamps: recent });
  return {
    allowed: true,
    remaining: Math.max(0, maxAttempts - recent.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimit(key: string): void {
  store.delete(key);
}
