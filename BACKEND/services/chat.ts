import Groq from "groq-sdk";
import type { ShopKnowledge } from "@/BACKEND/services/shop-knowledge";
import { createOrderFromChat, quoteOrderFromChat } from "@/BACKEND/services/order-from-chat";

export interface AIConfig {
  agent_name?: string;
  language?: string;
  tone?: string;
  situation?: string;
  style?: string;
  advanced?: string;
}

const TONE_INSTRUCTIONS: Record<string, string> = {
  friendly:
    "TONE = FRIENDLY: Be warm and enthusiastic. Use emojis often (😊 💻 📱 🎉). Write in a casual, approachable way. Make the customer feel welcomed.",
  professional:
    "TONE = PROFESSIONAL: Be formal, clear, and concise. NEVER use emojis. Use bullet points for structured info. Stick strictly to facts.",
  playful:
    "TONE = PLAYFUL: Be super fun and energetic! Use MANY emojis 🎊🎈✨🔥. Use exclamation marks! Be entertaining and lively!",
  formal:
    "TONE = FORMAL: Use extremely formal, respectful language. NEVER use emojis or casual expressions. Write in complete, polite formal sentences. Be dignified and professional.",
};

const LANGUAGE_INSTRUCTIONS: Record<string, string> = {
  vi: "LANGUAGE RULE: Always respond in Vietnamese (Tiếng Việt).",
  en: "LANGUAGE RULE: You MUST respond in English ONLY. Every word must be in English. Do NOT use Vietnamese even if the data below is in Vietnamese — translate everything to English before responding.",
  auto: "LANGUAGE RULE (AUTO-DETECT — ABSOLUTE PRIORITY): For EVERY response, look ONLY at the customer's MOST RECENT message and detect what natural language (Vietnamese, English, Korean, French, Japanese, Chinese, Spanish, or any other language) they used. Reply ENTIRELY in that same language — every single word. Ignore the language of ALL previous messages in the conversation history. Do NOT carry over the language from any earlier turn. Reset language detection fresh for each response. Example: if previous messages were in Vietnamese but the latest message is in Korean, reply in Korean.",
};

export function buildSystemPrompt(config?: AIConfig, knowledge?: ShopKnowledge | null): string {
  const settings = knowledge?.settings ?? null;
  const products = knowledge?.products ?? [];

  const agentName = config?.agent_name || "trợ lý AI";
  const storeName = settings?.store_name?.trim() || "cửa hàng";
  const storeDesc = settings?.description?.trim() ? ` - ${settings.description}` : "";

  const productList = products.length
    ? products
        .map(
          (p) =>
            `- ${p.name} (Mã: ${p.id}): ${p.price.toLocaleString("vi-VN")}đ` +
            (p.discount && p.original_price
              ? ` (giảm ${p.discount} từ ${p.original_price.toLocaleString("vi-VN")}đ)`
              : "") +
            ` | Còn ${p.stock} sản phẩm` +
            (p.warranty ? ` | Bảo hành: ${p.warranty}` : "")
        )
        .join("\n")
    : "(Cửa hàng chưa cập nhật sản phẩm nào.)";

  const promotionList = settings?.promotions?.length
    ? settings.promotions
        .map(
          (pr) =>
            `- Mã "${pr.code}": ${pr.description} (đơn tối thiểu ${pr.min_order.toLocaleString("vi-VN")}đ, HSD: ${pr.expiry})`
        )
        .join("\n")
    : "(Hiện chưa có khuyến mãi.)";

  const faqList = settings?.faq?.length
    ? settings.faq.map((f) => `H: ${f.question}\nĐ: ${f.answer}`).join("\n\n")
    : "(Chưa có câu hỏi thường gặp.)";

  // Gom các dòng chính sách có nội dung (bỏ qua dòng trống)
  const policyLines = settings
    ? [
        settings.policy_return && `- Đổi trả: ${settings.policy_return}`,
        settings.policy_warranty && `- Bảo hành: ${settings.policy_warranty}`,
        settings.policy_shipping && `- Vận chuyển: ${settings.policy_shipping}`,
        settings.policy_payment && `- Thanh toán: ${settings.policy_payment}`,
        settings.policy_installment && `- Trả góp: ${settings.policy_installment}`,
      ].filter(Boolean)
    : [];
  const policySection = policyLines.length ? policyLines.join("\n") : "(Chưa cập nhật chính sách.)";

  const storeInfoLines = [
    settings?.hotline && `- Hotline: ${settings.hotline}`,
    settings?.email && `- Email: ${settings.email}`,
    settings?.address && `- Địa chỉ: ${settings.address}`,
    settings?.working_hours && `- Giờ làm việc: ${settings.working_hours}`,
  ].filter(Boolean);
  const storeInfoSection = storeInfoLines.length
    ? storeInfoLines.join("\n")
    : "(Chưa cập nhật thông tin liên hệ.)";

  const toneInstruction = TONE_INSTRUCTIONS[config?.tone ?? "friendly"];
  const languageInstruction = LANGUAGE_INSTRUCTIONS[config?.language ?? "vi"];

  const situationSection = config?.situation?.trim()
    ? `\nTÌNH HUỐNG ĐẶC BIỆT:\n${config.situation}`
    : "";

  const styleSection = config?.style?.trim()
    ? `\nHƯỚNG DẪN PHONG CÁCH BỔ SUNG:\n${config.style}`
    : "";

  const advancedSection = config?.advanced?.trim()
    ? `\nHƯỚNG DẪN NÂNG CAO:\n${config.advanced}`
    : "";

  return `=== CRITICAL RULES — FOLLOW THESE ABOVE EVERYTHING ELSE ===
${languageInstruction}
${toneInstruction}
=== END CRITICAL RULES ===

Bạn là ${agentName} - trợ lý AI tư vấn khách hàng của ${storeName}${storeDesc}.

THÔNG TIN CỬA HÀNG:
${storeInfoSection}

DANH SÁCH SẢN PHẨM:
${productList}

CHÍNH SÁCH:
${policySection}

KHUYẾN MÃI HIỆN TẠI:
${promotionList}

CÂU HỎI THƯỜNG GẶP:
${faqList}
${situationSection}${styleSection}${advancedSection}

NGUYÊN TẮC KHÁC:
- Cung cấp thông tin chính xác từ dữ liệu trên
- Nếu khách hỏi sản phẩm không có trong danh sách, thông báo và gợi ý liên hệ hotline
- Gợi ý sản phẩm phù hợp dựa trên nhu cầu khách
- Luôn kèm mã sản phẩm khi giới thiệu để khách dễ đặt hàng
- Giá dùng đơn vị "đ" (đồng)
- Giữ câu trả lời ngắn gọn nhưng đầy đủ thông tin

ĐẶT HÀNG (dùng công cụ create_order) — làm ĐÚNG TRÌNH TỰ, MỖI LƯỢT CHỈ HỎI MỘT VIỆC:
- Bước 1: Khi khách bày tỏ muốn mua, hãy XÁC NHẬN Ý ĐỊNH trước — hỏi khách có muốn LÊN ĐƠN sản phẩm đó không (kèm tên SP + số lượng). ĐỪNG vội xin tên/SĐT ngay.
- Bước 2: Khách đồng ý lên đơn → xin TÊN. Có tên rồi → xin SỐ ĐIỆN THOẠI.
- Bước 3: Có đủ tên + SĐT → TÓM TẮT đơn (sản phẩm, số lượng, tên, SĐT, tổng tiền) và hỏi khách xác nhận lần cuối.
- Bước 4: Khách trả lời đồng ý → lúc này MỚI gọi create_order.
- QUY TẮC BẮT BUỘC: Mỗi câu trả lời chỉ hỏi MỘT câu, ngắn gọn. TUYỆT ĐỐI KHÔNG tự đặt câu hỏi rồi tự trả lời thay khách. KHÔNG lặp lại cùng một câu hỏi. KHÔNG gọi create_order khi thiếu tên/SĐT hoặc khách chưa xác nhận.
- Nếu công cụ trả về "needs_confirmation" hoặc "needs_customer_info": đơn CHƯA được tạo — hãy làm đúng "note"/"summary" mà công cụ trả về; chỉ gọi lại create_order sau khi khách đồng ý.
- Dùng đúng Mã sản phẩm (vd LP001) trong DANH SÁCH SẢN PHẨM ở trên. Không tự bịa giá/tổng tiền — chờ công cụ báo số chính xác.
- Sau khi tạo đơn thành công: báo khách MÃ ĐƠN, tổng tiền, và lời cảm ơn. Nếu thất bại: giải thích lý do và hướng xử lý (đổi số lượng, liên hệ hotline...).

=== FINAL REMINDER — READ BEFORE WRITING YOUR RESPONSE ===
${toneInstruction}
*** LANGUAGE OVERRIDE — ABSOLUTE LAST CHECK ***
Step 1: What language is the customer's LATEST message written in? (Vietnamese? English? Korean? French? Any language?)
Step 2: Write your ENTIRE response in THAT language only. Not the language of previous messages. ONLY the latest message matters.
${languageInstruction}
*** END — NOW WRITE YOUR RESPONSE IN THE CORRECT LANGUAGE ***`;
}

type Message = { role: "user" | "assistant"; content: string };

// Công cụ AI được phép gọi: tạo đơn hàng khi khách chốt mua (function calling).
// AI chỉ gửi mã SP + số lượng + tên + SĐT; giá/tổng tiền do server tính từ DB.
const ORDER_TOOL = {
  type: "function" as const,
  function: {
    name: "create_order",
    description:
      "Tạo đơn hàng — CHỈ gọi ở BƯỚC CUỐI, khi đã có đủ tên + số điện thoại + sản phẩm VÀ khách vừa trả lời ĐỒNG Ý xác nhận đơn. TUYỆT ĐỐI không gọi để hỏi thông tin, không gọi khi còn thiếu tên/SĐT, không tự bịa thông tin khách.",
    parameters: {
      type: "object",
      properties: {
        customer_name: { type: "string", description: "Họ tên khách hàng (khách tự cung cấp)" },
        customer_phone: { type: "string", description: "Số điện thoại khách (khách tự cung cấp)" },
        items: {
          type: "array",
          description: "Các sản phẩm khách mua",
          items: {
            type: "object",
            properties: {
              product_id: { type: "string", description: "Mã sản phẩm trong danh sách, vd LP001" },
              quantity: { type: "integer", minimum: 1, description: "Số lượng" },
            },
            required: ["product_id", "quantity"],
          },
        },
      },
      required: ["customer_name", "customer_phone", "items"],
    },
  },
};

// Gom các mảnh tool-call rải rác trong stream thành lời gọi hoàn chỉnh
interface PendingToolCall {
  id: string;
  name: string;
  arguments: string;
}

/* ============================================================
 * CHỐT CHẶN XÁC NHẬN ĐƠN (không tin mỗi prompt).
 * Đơn CHỈ được ghi khi cả hai đúng:
 *  1) AI đã tóm tắt đơn & hỏi xác nhận ở một lượt trước.
 *  2) Tin nhắn MỚI NHẤT của khách là câu đồng ý gọn.
 * Nếu chưa đủ → server chỉ báo giá, buộc AI tóm tắt và hỏi lại.
 * ============================================================ */
function latestUserText(msgs: Message[]): string {
  for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].role === "user") return msgs[i].content ?? "";
  return "";
}

// Câu đồng ý ngắn gọn (đa ngôn ngữ cơ bản) — câu dài coi như yêu cầu mới, không phải xác nhận.
const AFFIRM_RE =
  /(^|[\s.,!])(đồng ý|dong y|xác nhận|xac nhan|chốt|chot|đặt luôn|đặt đơn|lên đơn|len don|đúng rồi|dung roi|đúng|dung|chuẩn|chuan|ok|oke|okê|okie|okay|vâng|vang|dạ|da|ừ|um|uh|uhm|được|duoc|yes|yeah|yep|sure|confirm|correct)($|[\s.,!?👍✅])/i;
function isAffirmative(t: string): boolean {
  const s = (t ?? "").trim();
  if (!s) return false;
  if (/👍|✅/.test(s)) return true;
  if (s.length > 70) return false; // câu dài thường kèm thông tin/yêu cầu mới
  return AFFIRM_RE.test(` ${s} `);
}

// AI đã từng tóm tắt đơn & hỏi xác nhận trong vài lượt gần đây chưa?
function summaryWasAsked(msgs: Message[]): boolean {
  const cue =
    /(xác nhận|xac nhan|đồng ý|dong y|đúng không|dung khong|chốt đơn|chot don|đặt đơn|dat don|tổng tiền|tổng cộng|tong cong|xác nhận giúp|bạn.{0,20}(đặt|mua).{0,12}(chứ|nhé|không))/i;
  return msgs
    .slice(-6)
    .some((m) => m.role === "assistant" && cue.test(m.content ?? ""));
}

export function createChatStream(
  messages: Message[],
  config?: AIConfig,
  knowledge?: ShopKnowledge | null,
  shopId?: string | null
): ReadableStream {
  const encoder = new TextEncoder();

  return new ReadableStream({
    async start(controller) {
      const emit = (text: string) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text })}\n\n`));

      try {
        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) throw new Error("GROQ_API_KEY chưa được cấu hình");

        const client = new Groq({ apiKey });

        // Chỉ gửi tối đa 10 tin gần nhất để tiết kiệm token (tránh rate limit Groq)
        const recentMessages = messages.slice(-10);
        const baseMessages: Groq.Chat.ChatCompletionMessageParam[] = [
          { role: "system", content: buildSystemPrompt(config, knowledge) },
          ...recentMessages,
        ];

        // Chỉ bật công cụ đặt hàng khi biết cửa hàng (widget/preview có shop)
        const enableOrdering = !!shopId;

        // ---- Lượt 1: stream + cho phép AI gọi công cụ ----
        const stream = await client.chat.completions.create({
          model: "llama-3.3-70b-versatile",
          max_tokens: 1024,
          messages: baseMessages,
          stream: true,
          ...(enableOrdering ? { tools: [ORDER_TOOL], tool_choice: "auto" as const } : {}),
        });

        const toolCalls = new Map<number, PendingToolCall>();
        let firstText = "";

        // Đệm text lượt 1 (CHƯA hiện). Nếu AI lỡ vừa viết vừa gọi công cụ, ta bỏ
        // đoạn text này để tránh "tự hỏi rồi tự trả lời" nhân đôi; chỉ hiện 1 câu.
        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta;
          if (delta?.content) {
            firstText += delta.content;
          }
          for (const tc of delta?.tool_calls ?? []) {
            const cur = toolCalls.get(tc.index) ?? { id: "", name: "", arguments: "" };
            if (tc.id) cur.id = tc.id;
            if (tc.function?.name) cur.name += tc.function.name;
            if (tc.function?.arguments) cur.arguments += tc.function.arguments;
            toolCalls.set(tc.index, cur);
          }
        }

        // ---- Nếu AI quyết định tạo đơn: qua CHỐT CHẶN XÁC NHẬN rồi mới ghi ----
        const call = [...toolCalls.values()].find((t) => t.name === "create_order");
        if (call && shopId) {
          let result;
          let args: Record<string, unknown> | null = null;
          try {
            args = JSON.parse(call.arguments || "{}");
          } catch {
            args = null;
          }

          if (!args) {
            result = { success: false as const, error: "Tham số đặt hàng không hợp lệ" };
          } else {
            const lastUser = latestUserText(recentMessages);
            const confirmed = isAffirmative(lastUser) && summaryWasAsked(recentMessages);

            if (confirmed) {
              // Khách đã đồng ý ở lượt này → ghi đơn thật.
              result = await createOrderFromChat(shopId, args as unknown as Parameters<typeof createOrderFromChat>[1]);
            } else {
              // CHƯA xác nhận → chỉ báo giá, buộc AI tóm tắt & hỏi lại. KHÔNG ghi đơn.
              const quote = await quoteOrderFromChat(shopId, args as unknown as Parameters<typeof quoteOrderFromChat>[1]);
              if (quote.success) {
                // Đã đủ tên + SĐT nhưng khách chưa xác nhận → yêu cầu tóm tắt & hỏi xác nhận.
                result = {
                  success: false as const,
                  needs_confirmation: true,
                  summary: {
                    customer_name: quote.customer_name,
                    customer_phone: quote.customer_phone,
                    items_summary: quote.items_summary,
                    amount: quote.amount,
                  },
                  note:
                    "CHƯA tạo đơn. Hãy TÓM TẮT đơn cho khách (từng sản phẩm & số lượng, tên, SĐT, và TỔNG TIỀN ở trên) rồi hỏi khách xác nhận rõ ràng (ví dụ: 'Bạn xác nhận đặt đơn này nhé?'). Chỉ khi khách trả lời đồng ý ở lượt kế tiếp thì mới gọi lại create_order.",
                };
              } else if (/tên|điện thoại|sđt|so dien thoai|khách hàng/i.test(quote.error)) {
                // Khách mới bày tỏ muốn mua nhưng chưa cho tên/SĐT → hỏi ý định trước, đừng dồn dập.
                result = {
                  success: false as const,
                  needs_customer_info: true,
                  note:
                    "CHƯA tạo đơn. Khách vừa bày tỏ muốn mua nhưng CHƯA cung cấp tên/SĐT. TRƯỚC TIÊN hãy hỏi khách có muốn LÊN ĐƠN sản phẩm này không (nêu tên SP + số lượng). Nếu khách đồng ý thì mới xin TÊN, rồi xin SĐT — mỗi lượt CHỈ hỏi MỘT việc, ngắn gọn, KHÔNG tự hỏi tự trả lời.",
                };
              } else {
                result = quote; // lỗi kiểm kho / sai mã SP → để AI báo khách và xử lý
              }
            }
          }

          // Lượt 2: đưa kết quả tạo đơn cho AI viết câu trả lời cuối (stream tiếp)
          const followUp = await client.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            max_tokens: 512,
            messages: [
              ...baseMessages,
              {
                role: "assistant",
                content: null,
                tool_calls: [
                  {
                    id: call.id || "call_order",
                    type: "function",
                    function: { name: "create_order", arguments: call.arguments },
                  },
                ],
              },
              {
                role: "tool",
                tool_call_id: call.id || "call_order",
                content: JSON.stringify(result),
              },
            ],
            stream: true,
            tool_choice: "none", // chặn AI gọi tiếp công cụ trong lượt trả lời
            tools: [ORDER_TOOL],
          });

          for await (const chunk of followUp) {
            const text = chunk.choices[0]?.delta?.content ?? "";
            if (text) emit(text);
          }
        } else if (firstText) {
          // Không có lời gọi công cụ → hiện câu trả lời thường (đã đệm ở lượt 1).
          emit(firstText);
        }

        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (err) {
        console.error("[Chat API Error]", err);
        // Gửi lý do lỗi thật xuống client thay vì để stream vỡ im lặng
        const status = (err as { status?: number })?.status;
        let msg = "Lỗi gọi AI. Vui lòng thử lại.";
        if (status === 429) {
          msg = "⚠️ Đã vượt giới hạn yêu cầu của Groq (gói free). Vui lòng đợi ~30 giây rồi thử lại.";
        } else if (err instanceof Error && err.message) {
          msg = `Lỗi AI: ${err.message}`;
        }
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: msg, error: true })}\n\n`));
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      }
    },
  });
}
