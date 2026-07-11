import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import {
  DEFAULT_SHOP_SETTINGS,
  blankShopSettings,
  type ShopSettings,
} from "@/BACKEND/lib/default-shop-settings";

export interface Shop {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
}

/** Tạo dòng shop_settings cho một cửa hàng (nếu chưa có). */
async function seedShopSettings(shopId: string, settings: ShopSettings) {
  await supabaseAdmin
    .from("shop_settings")
    .upsert({ shop_id: shopId, ...settings, updated_at: new Date().toISOString() }, { onConflict: "shop_id" });
}

/**
 * Liệt kê cửa hàng của một tài khoản — KHÔNG tự tạo gì cả.
 * Tài khoản mới đăng ký sẽ có 0 cửa hàng và phải tự tạo ở trang "Chọn cửa hàng".
 */
export async function listShops(userId: string): Promise<Shop[]> {
  const { data } = await supabaseAdmin
    .from("shops")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  return (data ?? []) as Shop[];
}

/**
 * Lấy danh sách cửa hàng của một tài khoản.
 * Nếu chưa có cửa hàng nào → tạo "Cửa hàng của tôi" và DỜI dữ liệu cũ
 * (ai_config / api_keys / conversations chưa gắn shop_id) vào cửa hàng đó.
 * Chỉ dùng cho tác vụ migration dữ liệu cũ — KHÔNG dùng cho luồng đăng nhập thường.
 */
export async function getOrCreateShops(userId: string): Promise<Shop[]> {
  const { data: shops } = await supabaseAdmin
    .from("shops")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (shops && shops.length) return shops as Shop[];

  const { data: created, error } = await supabaseAdmin
    .from("shops")
    .insert({ user_id: userId, name: "Cửa hàng của tôi" })
    .select("*")
    .single();

  if (error || !created) throw new Error(error?.message ?? "Không tạo được cửa hàng");
  const shop = created as Shop;

  // Backfill dữ liệu cũ (chưa có shop_id) về cửa hàng mặc định.
  // Gồm cả products: danh mục demo (store-data.json đã seed) chưa gắn shop → gán vào shop này.
  await Promise.all([
    supabaseAdmin.from("ai_config").update({ shop_id: shop.id }).eq("user_id", userId).is("shop_id", null),
    supabaseAdmin.from("api_keys").update({ shop_id: shop.id }).eq("user_id", userId).is("shop_id", null),
    supabaseAdmin.from("conversations").update({ shop_id: shop.id }).eq("user_id", userId).is("shop_id", null),
    supabaseAdmin.from("products").update({ shop_id: shop.id }).is("shop_id", null),
    supabaseAdmin.from("customers").update({ shop_id: shop.id }).is("shop_id", null),
    supabaseAdmin.from("orders").update({ shop_id: shop.id }).is("shop_id", null),
  ]);

  // Cửa hàng mặc định = cửa hàng demo → seed kiến thức đầy đủ (TechShop) để AI chạy được ngay.
  await seedShopSettings(shop.id, DEFAULT_SHOP_SETTINGS);

  return [shop];
}

export async function createShop(userId: string, name: string): Promise<Shop> {
  const { data, error } = await supabaseAdmin
    .from("shops")
    .insert({ user_id: userId, name: name.trim() })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Không tạo được cửa hàng");
  const shop = data as Shop;

  // Cửa hàng MỚI bắt đầu với kiến thức rỗng (chủ shop tự nhập ở trang Cài đặt) —
  // giống thực tế: một cửa hàng mới mở chưa có sản phẩm/chính sách.
  await seedShopSettings(shop.id, blankShopSettings(shop.name));

  return shop;
}

/** Kiểm tra cửa hàng có thuộc về tài khoản này không (bảo mật). */
export async function assertShopOwner(userId: string, shopId: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("shops")
    .select("id")
    .eq("id", shopId)
    .eq("user_id", userId)
    .maybeSingle();
  return !!data;
}
