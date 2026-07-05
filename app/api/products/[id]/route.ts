import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/BACKEND/lib/supabase";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { assertShopOwner } from "@/BACKEND/services/shops";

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

// Kiểm tra sản phẩm có thuộc một cửa hàng của tài khoản này không.
async function ownsProduct(userId: string, productId: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("products")
    .select("shop_id")
    .eq("id", productId)
    .maybeSingle();
  if (!data?.shop_id) return false;
  return assertShopOwner(userId, data.shop_id as string);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { id } = await params;
  if (!(await ownsProduct(userId, id)))
    return Response.json({ error: "Không có quyền" }, { status: 403 });

  const body = await request.json();
  // Không cho đổi shop_id qua PATCH
  delete body.shop_id;

  const { data, error } = await supabaseAdmin
    .from("products")
    .update(body)
    .eq("id", id)
    .select()
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ product: data });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { id } = await params;
  if (!(await ownsProduct(userId, id)))
    return Response.json({ error: "Không có quyền" }, { status: 403 });

  const { error } = await supabaseAdmin.from("products").delete().eq("id", id);

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ success: true });
}
