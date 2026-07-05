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

// GET /api/ai-config?shop=... — cấu hình AI của MỘT cửa hàng
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const shopId = new URL(request.url).searchParams.get("shop");
  if (!shopId || !(await assertShopOwner(userId, shopId)))
    return Response.json({ error: "Thiếu hoặc sai cửa hàng" }, { status: 400 });

  const { data } = await supabaseAdmin
    .from("ai_config")
    .select("*")
    .eq("shop_id", shopId)
    .single();

  return Response.json({ config: data ?? null });
}

export async function PATCH(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const body = await request.json();
  const shopId = body.shopId as string | undefined;
  if (!shopId || !(await assertShopOwner(userId, shopId)))
    return Response.json({ error: "Thiếu hoặc sai cửa hàng" }, { status: 400 });

  const allowed = ["agent_name", "greeting", "situation", "style", "language", "tone", "advanced"];
  const updates: Record<string, string> = { updated_at: new Date().toISOString() };
  for (const key of allowed) {
    if (key in body) updates[key] = body[key];
  }

  const { data, error } = await supabaseAdmin
    .from("ai_config")
    .upsert({ shop_id: shopId, user_id: userId, ...updates }, { onConflict: "shop_id" })
    .select("*")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ config: data });
}
