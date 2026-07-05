import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { resolveApiKey } from "@/BACKEND/services/api-keys";
import { assertShopOwner } from "@/BACKEND/services/shops";

/**
 * Kiểm tra quyền thao tác trên một hội thoại. Chấp nhận 1 trong 2 danh tính:
 *  - JWT (Dashboard): phải là chủ cửa hàng sở hữu hội thoại.
 *  - apiKey (widget nhúng): shop của key phải trùng shop của hội thoại.
 * Hội thoại ẩn danh (shop_id NULL — luồng demo) chỉ cho thao tác khi không kèm key.
 */
async function authorize(
  request: NextRequest,
  conversationId: string,
  apiKey?: string | null
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const { data: conv } = await supabaseAdmin
    .from("conversations")
    .select("id, shop_id")
    .eq("id", conversationId)
    .maybeSingle();
  if (!conv) return { ok: false, status: 404, error: "Không tìm thấy hội thoại" };

  // 1) Dashboard: có JWT hợp lệ + là chủ shop
  const token =
    getTokenFromHeader(request.headers.get("authorization")) ??
    getTokenFromCookie(request.headers.get("cookie"));
  if (token) {
    try {
      const payload = await verifyToken(token);
      if (conv.shop_id && (await assertShopOwner(payload.userId, conv.shop_id))) {
        return { ok: true };
      }
    } catch {
      // token hỏng → thử tiếp bằng apiKey bên dưới
    }
  }

  // 2) Widget: apiKey phải trỏ đúng shop của hội thoại
  if (apiKey) {
    const resolved = await resolveApiKey(apiKey);
    if (resolved?.shopId && resolved.shopId === conv.shop_id) return { ok: true };
    return { ok: false, status: 403, error: "Khóa không có quyền với hội thoại này" };
  }

  // 3) Hội thoại ẩn danh (demo, không gắn shop) → cho phép
  if (!conv.shop_id) return { ok: true };

  return { ok: false, status: 401, error: "Không có quyền truy cập hội thoại" };
}

// GET — widget polling để nhận tin nhắn nhân viên trả lời (kèm ?key=chatai_pk_...)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const apiKey = new URL(request.url).searchParams.get("key");

  const auth = await authorize(request, id, apiKey);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });

  const { data, error } = await supabaseAdmin
    .from("conversations")
    .select("id, status, messages, updated_at")
    .eq("id", id)
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json(data);
}

// PATCH — cập nhật messages / status (Dashboard qua JWT, widget qua apiKey)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const { messages, status, apiKey } = body as {
    messages?: unknown[];
    status?: string;
    apiKey?: string;
  };

  const auth = await authorize(request, id, apiKey);
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (messages !== undefined) update.messages = messages;
  if (status !== undefined) update.status = status;

  const { error } = await supabaseAdmin
    .from("conversations")
    .update(update)
    .eq("id", id);

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true });
}
