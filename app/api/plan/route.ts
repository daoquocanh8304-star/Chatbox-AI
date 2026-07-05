import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { PLANS, type PlanId } from "@/BACKEND/services/usage";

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

// GET /api/plan — gói hiện tại của tài khoản + danh sách gói
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { data } = await supabaseAdmin
    .from("users")
    .select("plan")
    .eq("id", userId)
    .maybeSingle();

  const planId = (data?.plan as PlanId) ?? "free";
  return Response.json({
    current: PLANS[planId] ?? PLANS.free,
    plans: Object.values(PLANS),
  });
}

// PATCH /api/plan { plan: "free" | "pro" } — đổi gói.
// Thanh toán nằm ngoài phạm vi chuyên đề → thao tác nâng/hạ gói là MÔ PHỎNG
// (thực tế sẽ đi qua cổng thanh toán trước khi cập nhật).
export async function PATCH(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const plan = (body as { plan?: string }).plan;
  if (plan !== "free" && plan !== "pro")
    return Response.json({ error: "Gói không hợp lệ" }, { status: 400 });

  const { error } = await supabaseAdmin
    .from("users")
    .update({ plan })
    .eq("id", userId);

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true, plan: PLANS[plan] });
}
