import { NextRequest } from "next/server";
import { hashPassword, signToken } from "@/BACKEND/services/auth";
import { findUserByEmail, createUser } from "@/BACKEND/services/users-db";
import { rateLimit, getClientIp } from "@/BACKEND/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    // Chống spam tạo tài khoản: tối đa 5 lượt đăng ký / IP / phút
    const limited = rateLimit(`register:${getClientIp(request)}`, 5, 60_000);
    if (!limited.allowed) {
      return Response.json(
        { error: `Thao tác quá nhanh. Vui lòng đợi ${limited.retryAfterSeconds} giây.` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { name, email, password } = body as {
      name?: string;
      email?: string;
      password?: string;
    };

    if (!name || !email || !password) {
      return Response.json(
        { error: "Vui lòng điền đầy đủ họ tên, email và mật khẩu" },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: "Email không hợp lệ" }, { status: 400 });
    }

    if (password.length < 6) {
      return Response.json(
        { error: "Mật khẩu phải có ít nhất 6 ký tự" },
        { status: 400 }
      );
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return Response.json({ error: "Email đã được sử dụng" }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const user = await createUser({ name: name.trim(), email, passwordHash });

    const token = await signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
    });

    const response = Response.json(
      { message: "Đăng ký thành công", user, token },
      { status: 201 }
    );
    response.headers.set(
      "Set-Cookie",
      `auth_token=${token}; HttpOnly; Path=/; Max-Age=${7 * 24 * 3600}; SameSite=Lax`
    );
    return response;
  } catch {
    return Response.json({ error: "Lỗi server" }, { status: 500 });
  }
}
