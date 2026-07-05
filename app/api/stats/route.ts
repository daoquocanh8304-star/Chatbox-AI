import { NextRequest } from "next/server";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { assertShopOwner } from "@/BACKEND/services/shops";

interface ConvRow { created_at: string; status: string; messages: unknown }
interface OrderRow { order_code: string; customer_name: string; items: string; amount: number; status: string; created_at: string; channel: string }
interface ProductRow { id: string; price: number | null; description: string | null }
interface CustomerRow { tag: string | null; created_at: string }

function pct(cur: number, prev: number): number {
  if (prev === 0) return cur > 0 ? 100 : 0;
  return Math.round(((cur - prev) / prev) * 100);
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const SUCCESS_STATUSES = new Set(["completed", "success", "paid"]);

export async function GET(request: NextRequest) {
  const token =
    getTokenFromHeader(request.headers.get("authorization")) ??
    getTokenFromCookie(request.headers.get("cookie"));
  if (!token) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  let userId: string;
  try {
    userId = (await verifyToken(token)).userId;
  } catch {
    return Response.json({ error: "Token không hợp lệ" }, { status: 401 });
  }

  // Số liệu hội thoại tách theo ĐÚNG cửa hàng đang chọn — đồng bộ với trang Hội thoại
  const shopId = request.nextUrl.searchParams.get("shop");
  if (!shopId || !(await assertShopOwner(userId, shopId)))
    return Response.json({ error: "Thiếu hoặc sai cửa hàng" }, { status: 400 });

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const since60 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 60);

  const [convsRes, ordersRes, productsRes, customersRes, convTotalRes, convResolvedRes, recentConvRes] =
    await Promise.all([
      // Hội thoại của cửa hàng trong 60 ngày (đủ cho biểu đồ 30 ngày + so sánh tháng)
      supabaseAdmin
        .from("conversations")
        .select("created_at, status, messages")
        .eq("shop_id", shopId)
        .gte("created_at", since60.toISOString()),
      // Đơn hàng & sản phẩm & khách hàng — lọc theo cửa hàng đang chọn
      supabaseAdmin
        .from("orders")
        .select("order_code, customer_name, items, amount, status, created_at, channel")
        .eq("shop_id", shopId)
        .order("created_at", { ascending: false }),
      supabaseAdmin.from("products").select("id, price, description").eq("shop_id", shopId),
      supabaseAdmin.from("customers").select("tag, created_at").eq("shop_id", shopId),
      supabaseAdmin.from("conversations").select("id", { count: "exact", head: true }).eq("shop_id", shopId),
      supabaseAdmin.from("conversations").select("id", { count: "exact", head: true }).eq("shop_id", shopId).eq("status", "resolved"),
      supabaseAdmin
        .from("conversations")
        .select("id, customer_name, status, messages, updated_at, channel")
        .eq("shop_id", shopId)
        .order("updated_at", { ascending: false })
        .limit(5),
    ]);

  const convs = (convsRes.data ?? []) as ConvRow[];
  const orders = (ordersRes.data ?? []) as OrderRow[];
  const products = (productsRes.data ?? []) as ProductRow[];
  const customers = (customersRes.data ?? []) as CustomerRow[];

  // ---- Chuỗi 30 ngày (hội thoại + tin nhắn mỗi ngày) ----
  const daily: { label: string; conversations: number; messages: number }[] = [];
  const idx = new Map<string, number>();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    idx.set(dayKey(d), daily.length);
    daily.push({ label: String(d.getDate()).padStart(2, "0"), conversations: 0, messages: 0 });
  }

  // ---- Phân tích theo giờ (hôm nay) ----
  const hourly = Array.from({ length: 24 }, (_, h) => ({ hour: h, count: 0 }));

  let convMonth = 0, convLastMonth = 0, msgMonth = 0, msgLastMonth = 0, pendingConv = 0;
  for (const c of convs) {
    const d = new Date(c.created_at);
    const msgLen = Array.isArray(c.messages) ? c.messages.length : 0;
    const di = idx.get(dayKey(d));
    if (di !== undefined) { daily[di].conversations++; daily[di].messages += msgLen; }
    if (d >= startOfToday) hourly[d.getHours()].count++;
    if (d >= startOfMonth) { convMonth++; msgMonth += msgLen; }
    else if (d >= startOfLastMonth) { convLastMonth++; msgLastMonth += msgLen; }
    if (c.status === "pending") pendingConv++;
  }

  // ---- Doanh thu & đơn hàng (đơn thành công) ----
  let revenueMonth = 0, revenueLastMonth = 0, successMonth = 0, successLastMonth = 0;
  let successAll = 0, pendingOrders = 0;
  for (const o of orders) {
    const d = new Date(o.created_at);
    const isSuccess = SUCCESS_STATUSES.has(o.status);
    if (isSuccess) {
      successAll++;
      if (d >= startOfMonth) { revenueMonth += o.amount; successMonth++; }
      else if (d >= startOfLastMonth) { revenueLastMonth += o.amount; successLastMonth++; }
    } else if (o.status !== "cancelled") {
      pendingOrders++;
    }
  }

  const totalConv = convTotalRes.count ?? 0;
  const resolvedConv = convResolvedRes.count ?? 0;

  return Response.json({
    kpis: {
      revenue: revenueMonth,
      revenue_trend: pct(revenueMonth, revenueLastMonth),
      success_orders: successMonth,
      orders_trend: pct(successMonth, successLastMonth),
      messages_month: msgMonth,
      messages_trend: pct(msgMonth, msgLastMonth),
      conversations_month: convMonth,
      conversations_trend: pct(convMonth, convLastMonth),
    },
    daily,
    hourly,
    total_conversations: totalConv,
    conversion: { success: successAll, pending: pendingOrders, total: successAll + pendingOrders },
    resolution_rate: totalConv > 0 ? Math.round((resolvedConv / totalConv) * 100) : 0,
    recent_orders: orders.slice(0, 6),
    recent_conversations: recentConvRes.data ?? [],
    tasks: {
      pending_conversations: pendingConv,
      leads: customers.filter((c) => (c.tag ?? "").toLowerCase() === "mới" || c.tag === "Mới").length,
      products_no_price: products.filter((p) => !p.price || p.price <= 0).length,
      products_short_desc: products.filter((p) => !p.description || p.description.trim().length < 30).length,
    },
  });
}
