import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { assertShopOwner } from "@/BACKEND/services/shops";
import { escapeSearch } from "@/BACKEND/lib/sanitize";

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

// GET /api/orders?shop=...&search=&status= — đơn hàng của MỘT cửa hàng
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const shopId = searchParams.get("shop");
  if (!shopId || !(await assertShopOwner(userId, shopId)))
    return Response.json({ error: "Thiếu hoặc sai cửa hàng" }, { status: 400 });

  const search = searchParams.get("search");
  const status = searchParams.get("status");

  let query = supabaseAdmin
    .from("orders")
    .select("*")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false });

  if (search) {
    const s = escapeSearch(search);
    if (s) query = query.or(`customer_name.ilike.%${s}%,order_code.ilike.%${s}%`);
  }
  if (status && status !== "all") query = query.eq("status", status);

  const { data, error } = await query;
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ orders: data });
}
