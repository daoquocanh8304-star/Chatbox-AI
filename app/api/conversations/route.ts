import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { resolveApiKey } from "@/BACKEND/services/api-keys";
import { assertShopOwner } from "@/BACKEND/services/shops";
import { escapeSearch } from "@/BACKEND/lib/sanitize";

// GET — danh sách hội thoại của MỘT cửa hàng (dashboard, cần auth)
export async function GET(request: NextRequest) {
  const token =
    getTokenFromHeader(request.headers.get("authorization")) ??
    getTokenFromCookie(request.headers.get("cookie"));
  if (!token) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  let userId: string;
  try {
    const payload = await verifyToken(token);
    userId = payload.userId;
  } catch {
    return Response.json({ error: "Token không hợp lệ" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const search = searchParams.get("search");
  const shopId = searchParams.get("shop");

  if (!shopId || !(await assertShopOwner(userId, shopId)))
    return Response.json({ error: "Thiếu hoặc sai cửa hàng" }, { status: 400 });

  let query = supabaseAdmin
    .from("conversations")
    .select("id, customer_name, customer_phone, channel, status, messages, created_at, updated_at")
    .eq("shop_id", shopId)
    .order("updated_at", { ascending: false });

  if (status && status !== "all") query = query.eq("status", status);
  if (search) {
    const s = escapeSearch(search);
    if (s) query = query.or(`customer_name.ilike.%${s}%,customer_phone.ilike.%${s}%`);
  }

  const { data, error } = await query;
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ conversations: data });
}

// POST — tạo hội thoại mới (widget nhúng, không cần auth — định danh doanh nghiệp qua apiKey)
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const { customer_name, channel, apiKey, messages } = body as {
    customer_name?: string;
    channel?: string;
    apiKey?: string;
    messages?: unknown[];
  };

  // apiKey → cửa hàng sở hữu (NULL nếu là demo/ẩn danh)
  const resolved = await resolveApiKey(apiKey);

  const { data, error } = await supabaseAdmin
    .from("conversations")
    .insert({
      user_id: resolved?.userId ?? null,
      shop_id: resolved?.shopId ?? null,
      customer_name: customer_name || "Khách ẩn danh",
      channel: channel || "website",
      status: "pending",
      messages: Array.isArray(messages) ? messages : [],
    })
    .select("id")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ id: data.id }, { status: 201 });
}
