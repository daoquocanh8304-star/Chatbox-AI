import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { getOrCreateShops } from "@/BACKEND/services/shops";
import { DEFAULT_PRODUCTS } from "@/BACKEND/lib/default-shop-settings";

// POST /api/seed — seed dữ liệu mẫu (chỉ chạy 1 lần, yêu cầu đăng nhập)
export async function POST(request: NextRequest) {
  const token =
    getTokenFromHeader(request.headers.get("authorization")) ??
    getTokenFromCookie(request.headers.get("cookie"));
  if (!token) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });
  let userId: string;
  try {
    const payload = await verifyToken(token);
    userId = payload.userId;
  } catch {
    return Response.json({ error: "Token không hợp lệ" }, { status: 401 });
  }

  const results: Record<string, string> = {};

  // Cửa hàng mặc định của tài khoản (tạo + seed shop_settings nếu chưa có)
  const shops = await getOrCreateShops(userId);
  const defaultShopId = shops[0]?.id;

  // --- Products (danh mục mẫu, gắn vào cửa hàng mặc định) ---
  const products = DEFAULT_PRODUCTS.map((p) => ({ ...p, shop_id: defaultShopId }));
  const { error: pErr } = await supabaseAdmin
    .from("products")
    .upsert(products, { onConflict: "id" });
  results.products = pErr ? `Lỗi: ${pErr.message}` : `${products.length} sản phẩm đã seed`;

  // --- Customers ---
  const customers = [
    { name: "Nguyễn Văn An", phone: "0901234567", email: "an.nguyen@gmail.com", tag: "VIP", total_orders: 5, total_spent: 112500000, last_order_at: "2026-05-26T00:00:00Z" },
    { name: "Trần Thị Bích", phone: "0912345678", email: "bich.tran@gmail.com", tag: "Thường xuyên", total_orders: 3, total_spent: 67000000, last_order_at: "2026-05-25T00:00:00Z" },
    { name: "Lê Hoàng Cường", phone: "0923456789", email: "cuong.le@gmail.com", tag: "Mới", total_orders: 1, total_spent: 22990000, last_order_at: "2026-05-25T00:00:00Z" },
    { name: "Phạm Thị Dung", phone: "0934567890", email: "dung.pham@gmail.com", tag: "VIP", total_orders: 8, total_spent: 198000000, last_order_at: "2026-05-24T00:00:00Z" },
    { name: "Hoàng Minh Em", phone: "0945678901", email: "em.hoang@gmail.com", tag: "Thường xuyên", total_orders: 2, total_spent: 54000000, last_order_at: "2026-05-23T00:00:00Z" },
    { name: "Vũ Thị Phương", phone: "0956789012", email: "phuong.vu@gmail.com", tag: "VIP", total_orders: 4, total_spent: 89500000, last_order_at: "2026-05-22T00:00:00Z" },
    { name: "Đặng Văn Quân", phone: "0967890123", email: "quan.dang@gmail.com", tag: "Mới", total_orders: 1, total_spent: 19990000, last_order_at: "2026-05-20T00:00:00Z" },
  ];
  const { error: cErr } = await supabaseAdmin
    .from("customers")
    .insert(customers.map((c) => ({ ...c, shop_id: defaultShopId })));
  results.customers = cErr ? `Lỗi: ${cErr.message}` : `${customers.length} khách hàng đã seed`;

  // --- Orders ---
  const orders = [
    { order_code: "#DH-2341", customer_name: "Nguyễn Văn An", customer_phone: "0901234567", items: "iPhone 15 Pro Max 256GB", amount: 34990000, status: "pending", channel: "website", created_at: "2026-05-26T09:12:00Z" },
    { order_code: "#DH-2340", customer_name: "Trần Thị Bích", customer_phone: "0912345678", items: "MacBook Air M3 + Chuột", amount: 28500000, status: "shipping", channel: "zalo", created_at: "2026-05-26T08:45:00Z" },
    { order_code: "#DH-2339", customer_name: "Lê Hoàng Cường", customer_phone: "0923456789", items: "Laptop ASUS ROG", amount: 22990000, status: "completed", channel: "facebook", created_at: "2026-05-25T17:30:00Z" },
    { order_code: "#DH-2338", customer_name: "Phạm Thị Dung", customer_phone: "0934567890", items: "Samsung Galaxy S24", amount: 19990000, status: "completed", channel: "website", created_at: "2026-05-25T14:20:00Z" },
    { order_code: "#DH-2337", customer_name: "Hoàng Minh Em", customer_phone: "0945678901", items: "iPad Pro 12.9 inch", amount: 26990000, status: "cancelled", channel: "website", created_at: "2026-05-25T11:05:00Z" },
    { order_code: "#DH-2336", customer_name: "Vũ Thị Phương", customer_phone: "0956789012", items: "AirPods Pro + Sạc MagSafe", amount: 8990000, status: "completed", channel: "zalo", created_at: "2026-05-24T16:40:00Z" },
  ];
  const { error: oErr } = await supabaseAdmin
    .from("orders")
    .upsert(orders.map((o) => ({ ...o, shop_id: defaultShopId })), { onConflict: "order_code" });
  results.orders = oErr ? `Lỗi: ${oErr.message}` : `${orders.length} đơn hàng đã seed`;

  return Response.json({ success: true, results });
}
