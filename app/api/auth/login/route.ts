import { NextRequest } from "next/server";
import { verifyPassword, signToken } from "@/BACKEND/services/auth";
import { findUserByEmail, toPublicUser } from "@/BACKEND/services/users-db";
import { rateLimit, getClientIp } from "@/BACKEND/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    // Chống brute-force mật khẩu: tối đa 10 lần thử / IP / phút
    const limited = rateLimit(`login:${getClientIp(request)}`, 10, 60_000);
    if (!limited.allowed) {
      return Response.json(
        { error: `Thử đăng nhập quá nhiều. Vui lòng đợi ${limited.retryAfterSeconds} giây.` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { email, password } = body as {
      email?: string;
      password?: string;
    };

    if (!email || !password) {
      return Response.json(
        { error: "Vui lòng nhập email và mật khẩu" },
        { status: 400 }
      );
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return Response.json(
        { error: "Email hoặc mật khẩu không đúng" },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(password, user.password_hash);
    if (!isValid) {
      return Response.json(
        { error: "Email hoặc mật khẩu không đúng" },
        { status: 401 }
      );
    }

    const token = await signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
    });

    const response = Response.json({
      message: "Đăng nhập thành công",
      user: toPublicUser(user),
      token,
    });
    response.headers.set(
      "Set-Cookie",
      `auth_token=${token}; HttpOnly; Path=/; Max-Age=${7 * 24 * 3600}; SameSite=Lax`
    );
    return response;
  } catch {
    return Response.json({ error: "Lỗi server" }, { status: 500 });
  }
}
