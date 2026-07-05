import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { authenticateSecretKey } from "@/BACKEND/services/api-keys";
import { rateLimit } from "@/BACKEND/lib/rate-limit";

/**
 * API v1 — dành cho backend DOANH NGHIỆP gọi server-to-server bằng khóa bí mật.
 *   Authorization: Bearer chatai_sk_...
 * Khóa gắn với cửa hàng nào thì chỉ đọc/ghi dữ liệu của cửa hàng đó.
 */

async function auth(request: NextRequest) {
  const resolved = await authenticateSecretKey(request);
  if (!resolved?.shopId) {
    return { error: Response.json({ error: "Khóa bí mật không hợp lệ (Authorization: Bearer chatai_sk_...)" }, { status: 401 }) };
  }
  const limited = rateLimit(`v1:${resolved.shopId}`, 60, 60_000);
  if (!limited.allowed) {
    return { error: Response.json({ error: `Vượt giới hạn 60 yêu cầu/phút. Thử lại sau ${limited.retryAfterSeconds}s.` }, { status: 429 }) };
  }
  return { shopId: resolved.shopId };
}

// GET /api/v1/products — danh mục sản phẩm của cửa hàng
export async function GET(request: NextRequest) {
  const a = await auth(request);
  if ("error" in a) return a.error;

  const { data, error } = await supabaseAdmin
    .from("products")
    .select("id, name, category, price, original_price, discount, description, stock, warranty, specs, tags, created_at")
    .eq("shop_id", a.shopId)
    .order("category", { ascending: true });

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ data });
}

interface SyncProduct {
  id?: string;
  name?: string;
  category?: string;
  price?: number;
  original_price?: number | null;
  discount?: string | null;
  description?: string | null;
  stock?: number;
  warranty?: string | null;
  specs?: Record<string, unknown>;
  tags?: string[];
}

// POST /api/v1/products — đồng bộ (upsert theo id) tối đa 100 sản phẩm/lần.
// Use case: phần mềm quản kho của doanh nghiệp đẩy catalog sang ChatAI định kỳ.
export async function POST(request: NextRequest) {
  const a = await auth(request);
  if ("error" in a) return a.error;

  const body = await request.json().catch(() => null);
  const items = (body as { products?: SyncProduct[] })?.products;
  if (!Array.isArray(items) || items.length === 0)
    return Response.json({ error: "Body phải có dạng { products: [...] }" }, { status: 400 });
  if (items.length > 100)
    return Response.json({ error: "Tối đa 100 sản phẩm mỗi lần gọi" }, { status: 400 });

  const invalid = items.find(
    (p) => !p.id?.trim() || !p.name?.trim() || !p.category?.trim() || typeof p.price !== "number" || p.price < 0
  );
  if (invalid)
    return Response.json(
      { error: "Mỗi sản phẩm cần tối thiểu: id, name, category, price (số ≥ 0)", item: invalid },
      { status: 400 }
    );

  const rows = items.map((p) => ({
    id: p.id!.trim(),
    name: p.name!.trim(),
    category: p.category!.trim(),
    price: p.price!,
    original_price: p.original_price ?? null,
    discount: p.discount ?? null,
    description: p.description ?? null,
    stock: typeof p.stock === "number" && p.stock >= 0 ? p.stock : 0,
    warranty: p.warranty ?? null,
    specs: p.specs ?? {},
    tags: Array.isArray(p.tags) ? p.tags : [],
    shop_id: a.shopId, // luôn ép về cửa hàng của khóa — không cho ghi chéo shop
  }));

  const { error } = await supabaseAdmin.from("products").upsert(rows, { onConflict: "id" });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  return Response.json({ success: true, synced: rows.length });
}
