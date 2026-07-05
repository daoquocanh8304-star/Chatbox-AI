import { NextRequest } from "next/server";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { assertShopOwner } from "@/BACKEND/services/shops";
import { randomBytes } from "crypto";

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

// GET /api/widget-key?shop=...  — khóa CÔNG KHAI để nhúng widget của MỘT cửa hàng.
// Mỗi cửa hàng có đúng 1 khóa publishable; tự tạo lần đầu nếu chưa có.
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const shopId = new URL(request.url).searchParams.get("shop");
  if (!shopId || !(await assertShopOwner(userId, shopId)))
    return Response.json({ error: "Thiếu hoặc sai cửa hàng" }, { status: 400 });

  const { data: existing } = await supabaseAdmin
    .from("api_keys")
    .select("key_full, key_display")
    .eq("shop_id", shopId)
    .eq("type", "publishable")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (existing) {
    return Response.json({ key_full: existing.key_full, key_display: existing.key_display });
  }

  // Chưa có → tạo mới 1 khóa công khai cho cửa hàng này
  const raw = `chatai_pk_${randomBytes(24).toString("hex")}`;
  const display = `${raw.slice(0, 14)}${"•".repeat(20)}${raw.slice(-4)}`;

  const { data, error } = await supabaseAdmin
    .from("api_keys")
    .insert({
      user_id: userId,
      shop_id: shopId,
      name: "Khóa nhúng widget",
      type: "publishable",
      key_full: raw,
      key_display: display,
      is_active: true,
    })
    .select("key_full, key_display")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ key_full: data.key_full, key_display: data.key_display });
}
