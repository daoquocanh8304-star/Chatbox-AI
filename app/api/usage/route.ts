import { NextRequest } from "next/server";
import { verifyToken, getTokenFromHeader, getTokenFromCookie } from "@/BACKEND/services/auth";
import { assertShopOwner } from "@/BACKEND/services/shops";
import { getUsage, getPlanOfShopOwner, currentMonth } from "@/BACKEND/services/usage";

// GET /api/usage?shop=... — mức sử dụng tin nhắn AI của cửa hàng trong tháng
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

  const shopId = new URL(request.url).searchParams.get("shop");
  if (!shopId || !(await assertShopOwner(userId, shopId)))
    return Response.json({ error: "Thiếu hoặc sai cửa hàng" }, { status: 400 });

  const month = currentMonth();
  const [plan, used] = await Promise.all([getPlanOfShopOwner(shopId), getUsage(shopId, month)]);

  return Response.json({
    month,
    used,
    limit: plan.monthlyMessages,
    plan: { id: plan.id, label: plan.label, priceLabel: plan.priceLabel },
  });
}
