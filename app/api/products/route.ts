import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { assertShopOwner } from "@/BACKEND/services/shops";
import { escapeSearch } from "@/BACKEND/lib/sanitize";

async function getUserId(request: NextRequest): Promise<string | null> {
  const token =
    getTokenFromHeader(request.headers.get("authorization")) ??
    getTokenFromCookie(request.headers.get("cookie"));
  if (!token) return null;
  try {
    const payload = await verifyToken(token);
    return payload.userId;
  } catch {
    return null;
  }
}

// GET /api/products?shop=...&search=&category= — danh mục sản phẩm của MỘT cửa hàng
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const shopId = searchParams.get("shop");
  if (!shopId || !(await assertShopOwner(userId, shopId)))
    return Response.json({ error: "Thiếu hoặc sai cửa hàng" }, { status: 400 });

  const search = searchParams.get("search");
  const category = searchParams.get("category");

  let query = supabaseAdmin
    .from("products")
    .select("id, name, category, price, original_price, stock, discount, warranty, description, specs, tags, created_at")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: false });

  if (search) {
    const s = escapeSearch(search);
    if (s) query = query.or(`name.ilike.%${s}%,id.ilike.%${s}%`);
  }
  if (category && category !== "Tất cả") query = query.eq("category", category);

  const { data, error } = await query;
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ products: data });
}

export async function POST(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const body = await request.json();
  const shopId = body.shopId as string | undefined;
  if (!shopId || !(await assertShopOwner(userId, shopId)))
    return Response.json({ error: "Thiếu hoặc sai cửa hàng" }, { status: 400 });

  const product = {
    id: body.id,
    name: body.name,
    category: body.category,
    price: body.price,
    original_price: body.original_price ?? null,
    discount: body.discount ?? null,
    description: body.description ?? null,
    stock: body.stock ?? 0,
    warranty: body.warranty ?? null,
    specs: body.specs ?? {},
    tags: body.tags ?? [],
    shop_id: shopId,
  };

  const { data, error } = await supabaseAdmin
    .from("products")
    .insert(product)
    .select()
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ product: data }, { status: 201 });
}
