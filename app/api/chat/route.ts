import { NextRequest } from "next/server";
import { createChatStream, AIConfig } from "@/BACKEND/services/chat";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { resolveApiKey } from "@/BACKEND/services/api-keys";
import { getShopKnowledge, filterRelevantProducts } from "@/BACKEND/services/shop-knowledge";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { assertShopOwner } from "@/BACKEND/services/shops";
import { checkQuota, incrementUsage } from "@/BACKEND/services/usage";
import { rateLimit, getClientIp } from "@/BACKEND/lib/rate-limit";

// Trả một câu thông báo dưới dạng SSE để widget hiển thị như tin nhắn thường
function sseMessage(text: string, status = 200): Response {
  const body =
    `data: ${JSON.stringify({ text, error: true })}\n\n` + "data: [DONE]\n\n";
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
  });
}

async function getAIConfig(shopId: string): Promise<AIConfig | undefined> {
  const { data } = await supabaseAdmin
    .from("ai_config")
    .select("agent_name, language, tone, situation, style, advanced")
    .eq("shop_id", shopId)
    .maybeSingle();
  return data ?? undefined;
}

export async function POST(request: NextRequest) {
  try {
    const { messages, config: bodyConfig, apiKey, shopId: bodyShopId } = await request.json();

    if (!messages || !Array.isArray(messages)) {
      return Response.json({ error: "Invalid request" }, { status: 400 });
    }

    // ---- Định danh cửa hàng (BẮT BUỘC — không còn chế độ ẩn danh) ----
    // 1) Widget nhúng: apiKey (chatai_pk_...) → shop_id
    // 2) Preview trong Dashboard: shopId + JWT, phải là chủ cửa hàng
    let shopId: string | null = null;
    let isAuthenticatedPreview = false;

    if (apiKey) {
      const resolved = await resolveApiKey(apiKey);
      if (!resolved?.shopId) return sseMessage("Khóa nhúng không hợp lệ hoặc đã bị vô hiệu hoá.", 200);
      shopId = resolved.shopId;
    } else if (bodyShopId) {
      const token =
        getTokenFromHeader(request.headers.get("authorization")) ??
        getTokenFromCookie(request.headers.get("cookie"));
      if (!token) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });
      try {
        const payload = await verifyToken(token);
        if (!(await assertShopOwner(payload.userId, bodyShopId)))
          return Response.json({ error: "Không có quyền với cửa hàng này" }, { status: 403 });
      } catch {
        return Response.json({ error: "Token không hợp lệ" }, { status: 401 });
      }
      shopId = bodyShopId;
      isAuthenticatedPreview = true;
    } else {
      return sseMessage("Widget chưa được cấu hình khóa nhúng. Vui lòng kiểm tra thẻ <script data-key=...>.", 200);
    }

    // ---- Rate limit: chống spam đốt token AI (theo shop + theo IP) ----
    const ip = getClientIp(request);
    const byShop = rateLimit(`chat:shop:${shopId}`, 30, 60_000);
    const byIp = rateLimit(`chat:ip:${ip}`, 15, 60_000);
    if (!byShop.allowed || !byIp.allowed) {
      const wait = Math.max(byShop.retryAfterSeconds, byIp.retryAfterSeconds);
      return sseMessage(`Bạn gửi tin quá nhanh. Vui lòng đợi ${wait} giây rồi thử lại. 🙏`, 200);
    }

    // ---- Hạn mức theo gói dịch vụ (chỉ tính lượt chat thật từ widget;
    //      preview của chủ shop trong Dashboard không trừ hạn mức) ----
    if (!isAuthenticatedPreview) {
      const quota = await checkQuota(shopId!);
      if (!quota.allowed) {
        return sseMessage(
          "Xin lỗi, trợ lý AI tạm thời không phục vụ được (cửa hàng đã dùng hết hạn mức tin nhắn tháng này). Vui lòng liên hệ trực tiếp cửa hàng bạn nhé! 🙏",
          200
        );
      }
    }

    // Cấu hình AI: preview cho phép override từ body; widget luôn đọc từ DB.
    const config: AIConfig | undefined = isAuthenticatedPreview
      ? bodyConfig ?? (await getAIConfig(shopId!))
      : await getAIConfig(shopId!);

    // Kiến thức cửa hàng + RAG-lite: chỉ đưa sản phẩm liên quan câu hỏi vào prompt
    const knowledge = await getShopKnowledge(shopId);
    const latestUserMessage =
      [...messages].reverse().find((m: { role: string }) => m.role === "user")?.content ?? "";
    if (knowledge) {
      knowledge.products = filterRelevantProducts(knowledge.products, latestUserMessage);
    }

    // Ghi nhận usage (fire & forget — không chặn stream)
    if (!isAuthenticatedPreview) {
      incrementUsage(shopId!).catch(() => {});
    }

    const stream = createChatStream(
      messages.map((m: { role: string; content: string }) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
      config,
      knowledge,
      shopId // bật công cụ đặt hàng (function calling) theo đúng cửa hàng
    );

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
