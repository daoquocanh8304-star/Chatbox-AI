import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

// Chốt chặn phía server cho các trang cần đăng nhập.
// Chưa đăng nhập mà gõ thẳng /dashboard thì bị đưa về trang chủ kèm ?auth=login
// để trang chủ tự mở modal đăng nhập — đúng luồng: website → đăng nhập → chọn cửa hàng → dashboard.
// Không import BACKEND/services/auth vì file đó kéo theo bcryptjs vào bundle edge;
// logic secret giữ y hệt getJwtSecret() bên đó.
function getJwtSecret(): Uint8Array | null {
  const raw = process.env.JWT_SECRET;
  if (!raw && process.env.NODE_ENV === "production") return null; // production thiếu secret: chặn luôn
  return new TextEncoder().encode(raw ?? "dev-only-secret-do-not-use-in-production");
}

export async function proxy(request: NextRequest) {
  const token = request.cookies.get("auth_token")?.value;
  const secret = getJwtSecret();

  if (token && secret) {
    try {
      await jwtVerify(token, secret);
      return NextResponse.next(); // token hợp lệ → cho qua
    } catch {
      // token hỏng/hết hạn → rơi xuống redirect bên dưới
    }
  }

  const url = request.nextUrl.clone();
  url.pathname = "/";
  url.search = "?auth=login";
  const response = NextResponse.redirect(url);
  // Xoá cookie hỏng/hết hạn để lần sau không phải verify lại vô ích
  if (token) response.cookies.delete("auth_token");
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/chon-cua-hang"],
};
