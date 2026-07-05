import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import type { ShopSettings } from "@/BACKEND/lib/default-shop-settings";

/** Một sản phẩm như AI cần để tư vấn. */
export interface KnowledgeProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  original_price: number | null;
  discount: string | null;
  stock: number;
  warranty: string | null;
}

/** Toàn bộ "kiến thức" của một cửa hàng mà AI dùng để trả lời. */
export interface ShopKnowledge {
  settings: ShopSettings | null;
  products: KnowledgeProduct[];
}

/**
 * Đọc kiến thức của một cửa hàng TRỰC TIẾP từ Supabase (không dùng file tĩnh).
 * Dùng cho luồng chat: thông tin cửa hàng + chính sách + KM + FAQ + danh mục SP.
 */
export async function getShopKnowledge(shopId?: string | null): Promise<ShopKnowledge | null> {
  if (!shopId) return null;

  const [settingsRes, productsRes] = await Promise.all([
    supabaseAdmin.from("shop_settings").select("*").eq("shop_id", shopId).maybeSingle(),
    supabaseAdmin
      .from("products")
      .select("id, name, category, price, original_price, discount, stock, warranty")
      .eq("shop_id", shopId)
      .order("category", { ascending: true }),
  ]);

  const settings = (settingsRes.data as ShopSettings | null) ?? null;
  const products = (productsRes.data as KnowledgeProduct[] | null) ?? [];

  if (!settings && products.length === 0) return null;
  return { settings, products };
}

/** Bỏ dấu tiếng Việt + thường hoá, để so khớp không phụ thuộc dấu. */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d");
}

/** Số sản phẩm tối đa đưa vào prompt cho AI. */
export const MAX_PROMPT_PRODUCTS = 15;

/**
 * RAG-lite: chọn ra các sản phẩm LIÊN QUAN đến câu hỏi của khách thay vì
 * nhồi toàn bộ danh mục vào system prompt.
 *
 * Lý do: danh mục lớn (hàng trăm sản phẩm) sẽ vượt giới hạn token của mô hình
 * và tăng chi phí mỗi lượt chat. Cách làm: chấm điểm từng sản phẩm theo số
 * từ khóa (đã bỏ dấu) của câu hỏi xuất hiện trong tên / danh mục sản phẩm,
 * lấy tối đa MAX_PROMPT_PRODUCTS sản phẩm điểm cao nhất.
 *
 * Khi câu hỏi không khớp sản phẩm nào (vd: "shop mở cửa mấy giờ?") thì trả về
 * danh mục đầu danh sách để AI vẫn giới thiệu được sản phẩm khi cần.
 */
export function filterRelevantProducts(
  products: KnowledgeProduct[],
  query: string,
  max = MAX_PROMPT_PRODUCTS
): KnowledgeProduct[] {
  if (products.length <= max) return products;

  const tokens = normalize(query)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);

  if (!tokens.length) return products.slice(0, max);

  const scored = products.map((p) => {
    const name = normalize(p.name);
    const category = normalize(p.category);
    const id = normalize(p.id);
    let score = 0;
    for (const t of tokens) {
      if (name.includes(t)) score += 3;
      if (category.includes(t)) score += 2;
      if (id.includes(t)) score += 2;
    }
    return { p, score };
  });

  const matched = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);

  // Không khớp gì → lấy nhóm đầu danh mục (đã sắp theo category) làm đại diện
  if (!matched.length) return products.slice(0, max);

  return matched.slice(0, max).map((s) => s.p);
}
