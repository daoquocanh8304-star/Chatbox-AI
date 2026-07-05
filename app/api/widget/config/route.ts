import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { resolveApiKey } from "@/BACKEND/services/api-keys";

const DEFAULTS = {
  agent_name: "Trợ lý AI",
  greeting: "Xin chào! Tôi có thể giúp gì cho bạn? 😊",
};

// GET /api/widget/config?key=...  — cấu hình công khai cho widget nhúng (không cần auth)
// Chỉ trả các trường an toàn để hiển thị: tên trợ lý + lời chào. Không lộ situation/style/advanced.
// Chỉ chấp nhận khóa CÔNG KHAI (pk_) — khóa bí mật không được xuất hiện trên trình duyệt.
export async function GET(request: NextRequest) {
  const key = new URL(request.url).searchParams.get("key");
  const resolved = await resolveApiKey(key, "publishable");

  if (!resolved?.shopId) {
    // Không có key hợp lệ → chỉ trả giá trị mặc định, không đọc cấu hình của
    // bất kỳ cửa hàng nào (tránh lộ dữ liệu tenant khác).
    return Response.json({
      valid: false,
      agent_name: DEFAULTS.agent_name,
      greeting: DEFAULTS.greeting,
    });
  }

  const { data } = await supabaseAdmin
    .from("ai_config")
    .select("agent_name, greeting")
    .eq("shop_id", resolved.shopId)
    .single();

  return Response.json({
    valid: true,
    agent_name: data?.agent_name || DEFAULTS.agent_name,
    greeting: data?.greeting || DEFAULTS.greeting,
  });
}
