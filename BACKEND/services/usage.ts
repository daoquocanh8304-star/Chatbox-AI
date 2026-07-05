import { supabaseAdmin } from "@/BACKEND/lib/supabase";

/**
 * Gói dịch vụ (SaaS plan) + đo lường mức sử dụng.
 *
 * Mô hình: gói gắn với TÀI KHOẢN (users.plan), hạn mức tính THEO TỪNG CỬA HÀNG
 * mỗi tháng (bảng ai_usage). Mỗi lượt khách hỏi AI qua widget = 1 tin nhắn.
 * Thanh toán không nằm trong phạm vi chuyên đề — nâng gói là thao tác mô phỏng.
 */

export type PlanId = "free" | "pro";

export interface PlanInfo {
  id: PlanId;
  label: string;
  /** Số tin nhắn AI tối đa / cửa hàng / tháng. */
  monthlyMessages: number;
  /** Giá hiển thị (mô phỏng). */
  priceLabel: string;
}

export const PLANS: Record<PlanId, PlanInfo> = {
  free: { id: "free", label: "Free", monthlyMessages: 100, priceLabel: "0đ/tháng" },
  pro: { id: "pro", label: "Pro", monthlyMessages: 5000, priceLabel: "299.000đ/tháng" },
};

/** Tháng hiện tại dạng 'YYYY-MM' (khóa đếm usage). */
export function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

/** Gói của tài khoản sở hữu một cửa hàng. */
export async function getPlanOfShopOwner(shopId: string): Promise<PlanInfo> {
  const { data: shop } = await supabaseAdmin
    .from("shops")
    .select("user_id")
    .eq("id", shopId)
    .maybeSingle();
  if (!shop) return PLANS.free;

  const { data: user } = await supabaseAdmin
    .from("users")
    .select("plan")
    .eq("id", shop.user_id)
    .maybeSingle();

  return PLANS[(user?.plan as PlanId) ?? "free"] ?? PLANS.free;
}

/** Số tin nhắn AI cửa hàng đã dùng trong tháng. */
export async function getUsage(shopId: string, month = currentMonth()): Promise<number> {
  const { data } = await supabaseAdmin
    .from("ai_usage")
    .select("messages")
    .eq("shop_id", shopId)
    .eq("month", month)
    .maybeSingle();
  return data?.messages ?? 0;
}

export interface QuotaCheck {
  allowed: boolean;
  used: number;
  limit: number;
  plan: PlanInfo;
}

/** Kiểm tra cửa hàng còn hạn mức tin nhắn AI trong tháng không. */
export async function checkQuota(shopId: string): Promise<QuotaCheck> {
  const [plan, used] = await Promise.all([getPlanOfShopOwner(shopId), getUsage(shopId)]);
  return { allowed: used < plan.monthlyMessages, used, limit: plan.monthlyMessages, plan };
}

/**
 * Cộng 1 tin nhắn vào bộ đếm tháng hiện tại.
 * Đọc-rồi-ghi (không atomic) — chấp nhận sai số nhỏ khi 2 request trùng nhau,
 * đổi lại không cần stored procedure; đủ cho mục đích hạn mức.
 */
export async function incrementUsage(shopId: string): Promise<void> {
  const month = currentMonth();
  const used = await getUsage(shopId, month);
  await supabaseAdmin
    .from("ai_usage")
    .upsert(
      { shop_id: shopId, month, messages: used + 1, updated_at: new Date().toISOString() },
      { onConflict: "shop_id,month" }
    );
}
