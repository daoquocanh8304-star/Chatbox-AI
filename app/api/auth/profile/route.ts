import { NextRequest } from "next/server";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { findUserById, findUserByEmail, updateUserProfile } from "@/BACKEND/services/users-db";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function PATCH(request: NextRequest) {
  try {
    const token =
      getTokenFromHeader(request.headers.get("authorization")) ??
      getTokenFromCookie(request.headers.get("cookie"));
    if (!token) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

    const payload = await verifyToken(token);
    const me = await findUserById(payload.userId);
    if (!me) return Response.json({ error: "Người dùng không tồn tại" }, { status: 404 });

    const body = (await request.json()) as {
      name?: string; company?: string; phone?: string; address?: string; email?: string; avatar?: string;
    };

    // Avatar: chỉ nhận data-URL ảnh đã crop phía client, chặn payload quá lớn.
    if (body.avatar !== undefined && body.avatar !== "") {
      if (!/^data:image\/(jpeg|png|webp);base64,/.test(body.avatar)) {
        return Response.json({ error: "Định dạng ảnh không hợp lệ" }, { status: 400 });
      }
      if (body.avatar.length > 400_000) {
        return Response.json({ error: "Ảnh quá lớn, vui lòng chọn ảnh nhỏ hơn" }, { status: 400 });
      }
    }

    const name = body.name?.trim();
    if (name !== undefined && name.length === 0) {
      return Response.json({ error: "Họ và tên không được để trống" }, { status: 400 });
    }

    // Email là định danh đăng nhập — nếu đổi thì phải hợp lệ + chưa ai dùng.
    let email: string | undefined;
    if (body.email !== undefined) {
      email = body.email.trim().toLowerCase();
      if (!EMAIL_RE.test(email)) {
        return Response.json({ error: "Email không hợp lệ" }, { status: 400 });
      }
      if (email !== me.email.toLowerCase()) {
        const existing = await findUserByEmail(email);
        if (existing && existing.id !== me.id) {
          return Response.json({ error: "Email này đã được sử dụng" }, { status: 409 });
        }
      }
    }

    const phone = body.phone?.trim();
    if (phone && !/^[0-9+()\s.-]{6,20}$/.test(phone)) {
      return Response.json({ error: "Số điện thoại không hợp lệ" }, { status: 400 });
    }

    const user = await updateUserProfile(me.id, {
      name,
      company: body.company?.trim(),
      phone,
      address: body.address?.trim(),
      email,
      avatar: body.avatar,
    });

    return Response.json({ user });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    // Bảng users chưa chạy migration thêm cột hồ sơ → chỉ rõ cách sửa thay vì lỗi chung chung
    if (/column|schema cache/i.test(msg)) {
      return Response.json(
        { error: "Bảng users thiếu cột hồ sơ. Hãy chạy migration mục 9b trong BACKEND/db/schema.sql trên Supabase SQL Editor rồi thử lại." },
        { status: 500 }
      );
    }
    return Response.json({ error: msg || "Không thể cập nhật hồ sơ" }, { status: 500 });
  }
}
