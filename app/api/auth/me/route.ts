import { NextRequest } from "next/server";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { findUserById, toPublicUser } from "@/BACKEND/services/users-db";

export async function GET(request: NextRequest) {
  try {
    const token =
      getTokenFromHeader(request.headers.get("authorization")) ??
      getTokenFromCookie(request.headers.get("cookie"));

    if (!token) {
      return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const payload = await verifyToken(token);
    const user = await findUserById(payload.userId);

    if (!user) {
      return Response.json({ error: "Người dùng không tồn tại" }, { status: 404 });
    }

    return Response.json({ user: toPublicUser(user) });
  } catch {
    return Response.json(
      { error: "Token không hợp lệ hoặc đã hết hạn" },
      { status: 401 }
    );
  }
}
