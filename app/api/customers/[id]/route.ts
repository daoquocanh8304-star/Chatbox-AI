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

// Phân loại khách hợp lệ — khách do AI tạo mặc định 'Mới',
// chủ shop nâng/hạ loại thủ công dựa trên số đơn + chi tiêu hiển thị trên bảng.
const ALLOWED_TAGS = ["Mới", "Thường xuyên", "VIP"] as const;

// PATCH /api/customers/[id] — đổi phân loại khách (chỉ chủ cửa hàng sở hữu khách)
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { id } = await params;
  const { tag } = (await request.json().catch(() => ({}))) as { tag?: string };

  if (!tag || !ALLOWED_TAGS.includes(tag as (typeof ALLOWED_TAGS)[number])) {
    return Response.json({ error: "Phân loại không hợp lệ" }, { status: 400 });
  }

  const { data: customer } = await supabaseAdmin
    .from("customers")
    .select("id, shop_id")
    .eq("id", id)
    .single();
  if (!customer) return Response.json({ error: "Không tìm thấy khách hàng" }, { status: 404 });
  if (!customer.shop_id || !(await assertShopOwner(userId, customer.shop_id))) {
    return Response.json({ error: "Không có quyền với khách hàng này" }, { status: 403 });
  }

  const { data, error } = await supabaseAdmin
    .from("customers")
    .update({ tag })
    .eq("id", id)
    .select("*")
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });

  return Response.json({ customer: data });
}
