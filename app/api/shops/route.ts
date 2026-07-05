import { NextRequest } from "next/server";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { getOrCreateShops, createShop } from "@/BACKEND/services/shops";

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

// GET — danh sách cửa hàng (tự tạo cửa hàng mặc định nếu chưa có)
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });
  try {
    const shops = await getOrCreateShops(userId);
    return Response.json({ shops });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}

// POST — tạo cửa hàng mới
export async function POST(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { name } = await request.json();
  if (!name?.trim()) return Response.json({ error: "Tên cửa hàng không được trống" }, { status: 400 });

  try {
    const shop = await createShop(userId, name);
    return Response.json({ shop }, { status: 201 });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
