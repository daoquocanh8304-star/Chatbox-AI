import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { authenticateSecretKey } from "@/BACKEND/services/api-keys";
import { rateLimit } from "@/BACKEND/lib/rate-limit";

// GET /api/v1/conversations?status=&limit= — xuất hội thoại của cửa hàng
// (server-to-server, khóa bí mật). Use case: doanh nghiệp kéo hội thoại về CRM riêng.
export async function GET(request: NextRequest) {
  const resolved = await authenticateSecretKey(request);
  if (!resolved?.shopId)
    return Response.json({ error: "Khóa bí mật không hợp lệ (Authorization: Bearer chatai_sk_...)" }, { status: 401 });

  const limited = rateLimit(`v1:${resolved.shopId}`, 60, 60_000);
  if (!limited.allowed)
    return Response.json({ error: `Vượt giới hạn 60 yêu cầu/phút. Thử lại sau ${limited.retryAfterSeconds}s.` }, { status: 429 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const limit = Math.min(Math.max(parseInt(searchParams.get("limit") ?? "50", 10) || 50, 1), 200);

  let query = supabaseAdmin
    .from("conversations")
    .select("id, customer_name, customer_phone, channel, status, messages, created_at, updated_at")
    .eq("shop_id", resolved.shopId)
    .order("updated_at", { ascending: false })
    .limit(limit);

  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ data });
}
