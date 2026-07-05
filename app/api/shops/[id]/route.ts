import { NextRequest } from "next/server";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { assertShopOwner } from "@/BACKEND/services/shops";

async function getUserId(request: NextRequest): Promise<string | null> {
  const token =
    getTokenFromHeader(request.headers.get("authorization")) ??
    getTokenFromCookie(request.headers.get("cookie"));
  if (!token) return null;
  try {
    const payload = await verifyToken(token);
    return payload.userId;
  } catch {
    return null;
  }
}

// PATCH — đổi tên cửa hàng
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { id } = await params;
  if (!(await assertShopOwner(userId, id)))
    return Response.json({ error: "Không tìm thấy cửa hàng" }, { status: 404 });

  const { name } = await request.json();
  if (!name?.trim()) return Response.json({ error: "Tên không được trống" }, { status: 400 });

  const { data, error } = await supabaseAdmin
    .from("shops")
    .update({ name: name.trim() })
    .eq("id", id)
    .select("*")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ shop: data });
}

// DELETE — xoá cửa hàng cùng TOÀN BỘ dữ liệu gắn theo nó (key, cấu hình AI, hội thoại,
// sản phẩm, khách hàng, đơn hàng, cài đặt, bộ đếm usage). Không cho xoá cửa hàng cuối cùng.
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { id } = await params;
  if (!(await assertShopOwner(userId, id)))
    return Response.json({ error: "Không tìm thấy cửa hàng" }, { status: 404 });

  const { count } = await supabaseAdmin
    .from("shops")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if ((count ?? 0) <= 1)
    return Response.json({ error: "Phải còn ít nhất 1 cửa hàng" }, { status: 400 });

  await Promise.all([
    supabaseAdmin.from("api_keys").delete().eq("shop_id", id),
    supabaseAdmin.from("ai_config").delete().eq("shop_id", id),
    supabaseAdmin.from("conversations").delete().eq("shop_id", id),
    supabaseAdmin.from("products").delete().eq("shop_id", id),
    supabaseAdmin.from("customers").delete().eq("shop_id", id),
    supabaseAdmin.from("orders").delete().eq("shop_id", id),
    supabaseAdmin.from("shop_settings").delete().eq("shop_id", id),
    supabaseAdmin.from("ai_usage").delete().eq("shop_id", id),
  ]);
  const { error } = await supabaseAdmin.from("shops").delete().eq("id", id);

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true });
}
