import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify, type JWTPayload } from "jose";

// Production BẮT BUỘC đặt JWT_SECRET — nếu để secret mặc định lộ ra ngoài,
// ai cũng có thể tự ký token giả mạo bất kỳ tài khoản nào.
// Kiểm tra tại thời điểm SỬ DỤNG (không phải lúc nạp module) để `next build`
// không cần secret; request thật ở production vẫn bị chặn nếu thiếu.
let cachedSecret: Uint8Array | null = null;
function getJwtSecret(): Uint8Array {
  if (cachedSecret) return cachedSecret;
  const raw = process.env.JWT_SECRET;
  if (!raw && process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET chưa được cấu hình — bắt buộc khi chạy production.");
  }
  cachedSecret = new TextEncoder().encode(raw ?? "dev-only-secret-do-not-use-in-production");
  return cachedSecret;
}

const JWT_EXPIRES_IN = "7d";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export interface TokenPayload extends JWTPayload {
  userId: string;
  email: string;
  name: string;
}

export async function signToken(
  payload: Omit<TokenPayload, keyof JWTPayload>
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRES_IN)
    .sign(getJwtSecret());
}

export async function verifyToken(token: string): Promise<TokenPayload> {
  const { payload } = await jwtVerify(token, getJwtSecret());
  return payload as TokenPayload;
}

export function getTokenFromHeader(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  return authHeader.slice(7);
}

export function getTokenFromCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/(?:^|;\s*)auth_token=([^;]+)/);
  return match ? match[1] : null;
}
