import { NextRequest } from "next/server";
import {
  verifyToken, getTokenFromHeader, getTokenFromCookie,
  verifyPassword, hashPassword,
} from "@/BACKEND/services/auth";
import { findUserById, updateUserPassword } from "@/BACKEND/services/users-db";
import { rateLimit, getClientIp } from "@/BACKEND/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const limited = rateLimit(`change-pw:${getClientIp(request)}`, 10, 60_000);
    if (!limited.allowed) {
      return Response.json(
        { error: `Thử quá nhiều lần. Vui lòng đợi ${limited.retryAfterSeconds} giây.` },
        { status: 429 }
      );
    }

    const token =
      getTokenFromHeader(request.headers.get("authorization")) ??
      getTokenFromCookie(request.headers.get("cookie"));
    if (!token) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

    const payload = await verifyToken(token);
    const me = await findUserById(payload.userId);
    if (!me) return Response.json({ error: "Người dùng không tồn tại" }, { status: 404 });

    const { current, next } = (await request.json()) as { current?: string; next?: string };
    if (!current || !next) {
      return Response.json({ error: "Vui lòng nhập đủ mật khẩu" }, { status: 400 });
    }
    if (next.length < 6) {
      return Response.json({ error: "Mật khẩu mới cần ít nhất 6 ký tự" }, { status: 400 });
    }

    const ok = await verifyPassword(current, me.password_hash);
    if (!ok) return Response.json({ error: "Mật khẩu hiện tại không đúng" }, { status: 400 });

    await updateUserPassword(me.id, await hashPassword(next));
    return Response.json({ message: "Đã đổi mật khẩu" });
  } catch {
    return Response.json({ error: "Không thể đổi mật khẩu" }, { status: 500 });
  }
}
