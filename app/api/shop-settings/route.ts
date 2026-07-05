import { NextRequest } from "next/server";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { assertShopOwner } from "@/BACKEND/services/shops";
import { blankShopSettings } from "@/BACKEND/lib/default-shop-settings";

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

// Các cột được phép cập nhật (whitelist)
const EDITABLE = [
  "store_name",
  "description",
  "hotline",
  "email",
  "address",
  "working_hours",
  "policy_return",
  "policy_warranty",
  "policy_shipping",
  "policy_payment",
  "policy_installment",
  "promotions",
  "faq",
] as const;

// GET /api/shop-settings?shop=... — kiến thức/cài đặt của MỘT cửa hàng
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const shopId = new URL(request.url).searchParams.get("shop");
  if (!shopId || !(await assertShopOwner(userId, shopId)))
    return Response.json({ error: "Thiếu hoặc sai cửa hàng" }, { status: 400 });

  const { data } = await supabaseAdmin
    .from("shop_settings")
    .select("*")
    .eq("shop_id", shopId)
    .maybeSingle();

  return Response.json({ settings: data ?? { shop_id: shopId, ...blankShopSettings("") } });
}

export async function PATCH(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const body = await request.json();
  const shopId = body.shopId as string | undefined;
  if (!shopId || !(await assertShopOwner(userId, shopId)))
    return Response.json({ error: "Thiếu hoặc sai cửa hàng" }, { status: 400 });

  const updates: Record<string, unknown> = { shop_id: shopId, updated_at: new Date().toISOString() };
  for (const key of EDITABLE) {
    if (key in body) updates[key] = body[key];
  }

  const { data, error } = await supabaseAdmin
    .from("shop_settings")
    .upsert(updates, { onConflict: "shop_id" })
    .select("*")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ settings: data });
}
