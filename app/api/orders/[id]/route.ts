import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { assertShopOwner } from "@/BACKEND/services/shops";

async function getUserId(request: NextRequest): Promise<string | null> {
  const token =
    getTokenFromHeader(request.headers.get("authorization")) ??
    getTokenFromCookie(request.headers.get("cookie"));
  if (!token) return null;
  try {
    return (await verifyToken(token)).userId;
  } catch {
    return null;
  }
}

const ALLOWED_STATUS = ["pending", "shipping", "completed", "cancelled"] as const;

// PATCH /api/orders/[id] — đổi trạng thái đơn (chỉ chủ cửa hàng sở hữu đơn)
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { id } = await params;
  const { status } = (await request.json().catch(() => ({}))) as { status?: string };

  if (!status || !ALLOWED_STATUS.includes(status as (typeof ALLOWED_STATUS)[number])) {
    return Response.json({ error: "Trạng thái không hợp lệ" }, { status: 400 });
  }

  // Tìm đơn → xác minh đơn thuộc cửa hàng của người đang đăng nhập
  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("id, shop_id")
    .eq("id", id)
    .single();
  if (!order) return Response.json({ error: "Không tìm thấy đơn hàng" }, { status: 404 });
  if (!order.shop_id || !(await assertShopOwner(userId, order.shop_id))) {
    return Response.json({ error: "Không có quyền với đơn hàng này" }, { status: 403 });
  }

  const { data, error } = await supabaseAdmin
    .from("orders")
    .update({ status })
    .eq("id", id)
    .select("*")
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });

  return Response.json({ order: data });
}
