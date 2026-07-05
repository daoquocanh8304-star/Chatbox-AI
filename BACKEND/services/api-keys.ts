import { supabaseAdmin } from "@/BACKEND/lib/supabase";

export interface ResolvedKey {
  userId: string;
  shopId: string | null;
  type: "publishable" | "secret";
}

/**
 * Phân giải một API key thô (chatai_pk_/chatai_sk_...) thành { userId, shopId }.
 * Trả về null nếu key trống, không tồn tại hoặc đã bị vô hiệu hoá.
 * Đồng thời cập nhật last_used_at (không chặn — fire & forget).
 *
 * @param onlyType giới hạn loại khóa được chấp nhận — luồng widget (chạy trên
 *   trình duyệt) chỉ nhận khóa công khai `publishable`, tránh việc doanh nghiệp
 *   vô tình dán khóa bí mật `sk_` vào HTML công khai.
 */
export async function resolveApiKey(
  rawKey?: string | null,
  onlyType?: "publishable" | "secret"
): Promise<ResolvedKey | null> {
  const key = rawKey?.trim();
  if (!key) return null;

  const { data, error } = await supabaseAdmin
    .from("api_keys")
    .select("id, user_id, shop_id, is_active, type")
    .eq("key_full", key)
    .single();

  if (error || !data || !data.is_active) return null;
  if (onlyType && data.type !== onlyType) return null;

  // Đánh dấu thời điểm sử dụng gần nhất (không cần đợi kết quả)
  supabaseAdmin
    .from("api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", data.id)
    .then(() => {}, () => {});

  return {
    userId: data.user_id,
    shopId: data.shop_id ?? null,
    type: (data.type === "publishable" ? "publishable" : "secret") as "publishable" | "secret",
  };
}

/**
 * Xác thực request API v1 (server-to-server) bằng khóa BÍ MẬT:
 *   Authorization: Bearer chatai_sk_...
 * Trả về { shopId, userId } của khóa, hoặc null nếu thiếu/sai/không phải sk.
 */
export async function authenticateSecretKey(request: Request): Promise<ResolvedKey | null> {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  const key = header.slice(7).trim();
  if (!key.startsWith("chatai_sk_")) return null;
  return resolveApiKey(key, "secret");
}
