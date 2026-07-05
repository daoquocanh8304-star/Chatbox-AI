/**
 * Rate limiter in-memory (sliding window đơn giản).
 *
 * Đủ dùng cho quy mô chuyên đề (1 process). Khi triển khai nhiều instance
 * thì thay bằng Redis/Upstash — interface giữ nguyên.
 */

interface Bucket {
  count: number;
  resetAt: number; // epoch ms
}

const buckets = new Map<string, Bucket>();

// Dọn bucket hết hạn định kỳ để không phình bộ nhớ
const CLEANUP_INTERVAL = 5 * 60 * 1000;
let lastCleanup = Date.now();

function cleanup(now: number) {
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export interface RateLimitResult {
  allowed: boolean;
  /** Số giây còn lại tới khi cửa sổ reset (để báo cho client). */
  retryAfterSeconds: number;
}

/**
 * Kiểm tra + đếm một lượt gọi.
 * @param key   định danh nguồn gọi (vd: `chat:{apiKey}` hoặc `login:{ip}`)
 * @param limit số lượt tối đa trong cửa sổ
 * @param windowMs độ dài cửa sổ (ms)
 */
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  cleanup(now);

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    return { allowed: false, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

/** Lấy IP client từ request (đứng sau proxy thì đọc x-forwarded-for). */
export function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}
