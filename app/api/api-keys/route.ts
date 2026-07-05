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

// GET /api/api-keys?shop=... — danh sách key của MỘT cửa hàng
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const shopId = new URL(request.url).searchParams.get("shop");
  if (!shopId || !(await assertShopOwner(userId, shopId)))
    return Response.json({ error: "Thiếu hoặc sai cửa hàng" }, { status: 400 });

  const { data, error } = await supabaseAdmin
    .from("api_keys")
    .select("id, name, type, key_display, created_at, last_used_at, is_active")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false });

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ keys: data });
}

export async function POST(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { name, type: rawType, shopId } = await request.json();
  if (!name?.trim()) return Response.json({ error: "Tên không được trống" }, { status: 400 });
  if (!shopId || !(await assertShopOwner(userId, shopId)))
    return Response.json({ error: "Thiếu hoặc sai cửa hàng" }, { status: 400 });

  // type: 'publishable' (pk, nhúng công khai) | 'secret' (sk, gọi API server)
  const type = rawType === "publishable" ? "publishable" : "secret";
  const keyPrefix = type === "publishable" ? "chatai_pk_" : "chatai_sk_";

  const raw = `${keyPrefix}${randomBytes(24).toString("hex")}`;
  const prefix = raw.slice(0, 14);
  const suffix = raw.slice(-4);
  const display = `${prefix}${"•".repeat(20)}${suffix}`;

  const { data, error } = await supabaseAdmin
    .from("api_keys")
    .insert({ user_id: userId, shop_id: shopId, name: name.trim(), type, key_full: raw, key_display: display, is_active: true })
    .select("id, name, type, key_display, created_at, last_used_at, is_active")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });

  // Trả về key đầy đủ 1 lần duy nhất
  return Response.json({ key: data, key_full: raw }, { status: 201 });
}
