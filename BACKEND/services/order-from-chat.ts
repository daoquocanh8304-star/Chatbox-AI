import { supabaseAdmin } from "@/BACKEND/lib/supabase";

/**
 * Tạo đơn hàng từ hội thoại chatbot (AI function calling).
 *
 * AI chỉ gửi lên danh sách (mã sản phẩm + số lượng) — GIÁ và TỔNG TIỀN luôn
 * do server tính lại từ database, không tin số liệu mô hình sinh ra.
 */

export interface OrderItemInput {
  product_id: string;
  quantity: number;
}

export interface CreateOrderInput {
  customer_name: string;
  customer_phone: string;
  items: OrderItemInput[];
}

export type CreateOrderResult =
  | {
      success: true;
      order_code: string;
      amount: number;
      items_summary: string;
    }
  | { success: false; error: string };

export type QuoteOrderResult =
  | { success: true; amount: number; items_summary: string; customer_name: string; customer_phone: string }
  | { success: false; error: string };

function genOrderCode(): string {
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  const time = Date.now().toString(36).slice(-4).toUpperCase();
  return `DH-${time}${rand}`;
}

interface PricedOrder {
  name: string;
  phone: string;
  amount: number;
  itemsSummary: string;
  wanted: Map<string, number>;
  found: Map<string, { id: string; name: string; price: number; stock: number | null }>;
}

/**
 * Kiểm tra + định giá đơn từ DB (nguồn giá/tồn kho duy nhất) — KHÔNG ghi gì.
 * Dùng chung cho cả báo giá (xác nhận) lẫn tạo đơn thật.
 */
async function priceOrder(
  shopId: string,
  input: CreateOrderInput
): Promise<{ ok: true; data: PricedOrder } | { ok: false; error: string }> {
  const name = input.customer_name?.trim();
  const phone = input.customer_phone?.trim();
  if (!name) return { ok: false, error: "Thiếu tên khách hàng" };
  if (!phone || !/^[0-9+\s.-]{8,15}$/.test(phone))
    return { ok: false, error: "Số điện thoại không hợp lệ" };
  if (!Array.isArray(input.items) || input.items.length === 0)
    return { ok: false, error: "Đơn hàng chưa có sản phẩm nào" };

  // Chuẩn hoá items: gộp trùng mã, chặn số lượng bất thường
  const wanted = new Map<string, number>();
  for (const it of input.items) {
    const id = it.product_id?.trim();
    const qty = Math.floor(Number(it.quantity));
    if (!id || !Number.isFinite(qty) || qty < 1) continue;
    if (qty > 20) return { ok: false, error: `Số lượng ${qty} cho "${id}" quá lớn (tối đa 20/sản phẩm)` };
    wanted.set(id, (wanted.get(id) ?? 0) + qty);
  }
  if (wanted.size === 0) return { ok: false, error: "Danh sách sản phẩm không hợp lệ" };

  // Đọc sản phẩm THẬT từ DB (đúng cửa hàng) — nguồn giá duy nhất
  const { data: products, error: pErr } = await supabaseAdmin
    .from("products")
    .select("id, name, price, stock")
    .eq("shop_id", shopId)
    .in("id", [...wanted.keys()]);
  if (pErr) return { ok: false, error: pErr.message };

  const found = new Map((products ?? []).map((p) => [p.id, p]));
  const missing = [...wanted.keys()].filter((id) => !found.has(id));
  if (missing.length)
    return { ok: false, error: `Không tìm thấy sản phẩm: ${missing.join(", ")}. Hãy dùng đúng Mã sản phẩm trong danh sách.` };

  const short = [...wanted.entries()].find(([id, qty]) => (found.get(id)!.stock ?? 0) < qty);
  if (short) {
    const p = found.get(short[0])!;
    return { ok: false, error: `"${p.name}" chỉ còn ${p.stock} sản phẩm, không đủ số lượng ${short[1]}` };
  }

  // Tính tiền + mô tả đơn
  let amount = 0;
  const parts: string[] = [];
  for (const [id, qty] of wanted) {
    const p = found.get(id)!;
    amount += p.price * qty;
    parts.push(`${p.name} (${id}) x${qty}`);
  }
  return { ok: true, data: { name, phone, amount, itemsSummary: parts.join(", "), wanted, found } };
}

/** Chỉ BÁO GIÁ đơn để khách xác nhận — không ghi vào DB. */
export async function quoteOrderFromChat(
  shopId: string,
  input: CreateOrderInput
): Promise<QuoteOrderResult> {
  const priced = await priceOrder(shopId, input);
  if (!priced.ok) return { success: false, error: priced.error };
  const { name, phone, amount, itemsSummary } = priced.data;
  return { success: true, amount, items_summary: itemsSummary, customer_name: name, customer_phone: phone };
}

export async function createOrderFromChat(
  shopId: string,
  input: CreateOrderInput
): Promise<CreateOrderResult> {
  const priced = await priceOrder(shopId, input);
  if (!priced.ok) return { success: false, error: priced.error };
  const { name, phone, amount, itemsSummary, wanted, found } = priced.data;

  // Ghi đơn hàng
  const orderCode = genOrderCode();
  const { error: oErr } = await supabaseAdmin.from("orders").insert({
    order_code: orderCode,
    customer_name: name,
    customer_phone: phone,
    items: itemsSummary,
    amount,
    status: "pending",
    channel: "chatbot",
    shop_id: shopId,
  });
  if (oErr) return { success: false, error: oErr.message };

  // Trừ tồn kho (best-effort — không chặn đơn nếu lỗi)
  await Promise.all(
    [...wanted.entries()].map(([id, qty]) => {
      const p = found.get(id)!;
      return supabaseAdmin
        .from("products")
        .update({ stock: Math.max(0, (p.stock ?? 0) - qty) })
        .eq("id", id)
        .eq("shop_id", shopId);
    })
  ).catch(() => {});

  // Gắn/cập nhật hồ sơ khách hàng theo SĐT (mỗi shop một sổ khách riêng)
  try {
    const { data: existing } = await supabaseAdmin
      .from("customers")
      .select("id, total_orders, total_spent")
      .eq("shop_id", shopId)
      .eq("phone", phone)
      .maybeSingle();

    if (existing) {
      await supabaseAdmin
        .from("customers")
        .update({
          name,
          total_orders: (existing.total_orders ?? 0) + 1,
          total_spent: (existing.total_spent ?? 0) + amount,
          last_order_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
    } else {
      await supabaseAdmin.from("customers").insert({
        shop_id: shopId,
        name,
        phone,
        tag: "Mới",
        total_orders: 1,
        total_spent: amount,
        last_order_at: new Date().toISOString(),
      });
    }
  } catch {
    // hồ sơ khách là phụ — lỗi không làm hỏng đơn
  }

  return { success: true, order_code: orderCode, amount, items_summary: itemsSummary };
}
