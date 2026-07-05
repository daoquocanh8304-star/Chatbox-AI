"use client";

import { useState, useEffect, useCallback } from "react";
import { useShop } from "@/FRONTEND/context/ShopContext";

interface PlanInfo {
  id: "free" | "pro";
  label: string;
  monthlyMessages: number;
  priceLabel: string;
}

interface UsageInfo {
  month: string;
  used: number;
  limit: number;
  plan: { id: string; label: string; priceLabel: string };
}

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

const PLAN_FEATURES: Record<string, string[]> = {
  free: [
    "100 tin nhắn AI / cửa hàng / tháng",
    "Không giới hạn số cửa hàng",
    "Widget nhúng website",
    "Quản lý hội thoại, sản phẩm, đơn hàng",
  ],
  pro: [
    "5.000 tin nhắn AI / cửa hàng / tháng",
    "Không giới hạn số cửa hàng",
    "Widget nhúng website",
    "Quản lý hội thoại, sản phẩm, đơn hàng",
    "Ưu tiên hỗ trợ",
  ],
};

export default function GoiDichVu() {
  const { selectedShopId } = useShop();
  const [current, setCurrent] = useState<PlanInfo | null>(null);
  const [plans, setPlans] = useState<PlanInfo[]>([]);
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [planRes, usageRes] = await Promise.all([
      fetch("/api/plan", { headers: authHeaders() }),
      selectedShopId
        ? fetch(`/api/usage?shop=${selectedShopId}`, { headers: authHeaders() })
        : Promise.resolve(null),
    ]);
    if (planRes.ok) {
      const d = await planRes.json();
      setCurrent(d.current);
      setPlans(d.plans);
    }
    if (usageRes?.ok) setUsage(await usageRes.json());
    setLoading(false);
  }, [selectedShopId]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  async function switchPlan(planId: string) {
    setSwitching(planId);
    const res = await fetch("/api/plan", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ plan: planId }),
    });
    if (res.ok) await load();
    setSwitching(null);
  }

  const pct = usage ? Math.min(100, Math.round((usage.used / usage.limit) * 100)) : 0;
  const nearLimit = pct >= 80;

  return (
    <div className="h-full overflow-y-auto bg-gray-50 dark:bg-gray-900 p-6">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Gói dịch vụ</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
          Quản lý gói SaaS và theo dõi hạn mức tin nhắn AI của cửa hàng đang chọn
        </p>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Đang tải...</div>
      ) : (
        <div className="max-w-3xl space-y-6">
          {/* Mức sử dụng tháng này */}
          {usage && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-5">
              <div className="flex items-center justify-between mb-1">
                <h2 className="font-semibold text-gray-900 dark:text-white text-sm">
                  Tin nhắn AI đã dùng — tháng {usage.month}
                </h2>
                <span className={`text-sm font-bold ${nearLimit ? "text-red-500" : "text-gray-900 dark:text-white"}`}>
                  {usage.used.toLocaleString("vi-VN")} / {usage.limit.toLocaleString("vi-VN")}
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                Mỗi lượt khách hỏi trợ lý AI qua widget tính là 1 tin nhắn. Hết hạn mức, widget sẽ
                mời khách liên hệ trực tiếp thay vì gọi AI. Hạn mức tính riêng cho từng cửa hàng.
              </p>
              <div className="h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${nearLimit ? "bg-red-500" : "bg-brand-500"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              {nearLimit && (
                <p className="text-xs text-red-500 mt-2">
                  ⚠️ Cửa hàng sắp chạm hạn mức tháng này — cân nhắc nâng lên gói Pro.
                </p>
              )}
            </div>
          )}

          {/* Bảng gói */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {plans.map((plan) => {
              const isCurrent = current?.id === plan.id;
              const isPro = plan.id === "pro";
              return (
                <div
                  key={plan.id}
                  className={`bg-white dark:bg-gray-800 rounded-xl border shadow-sm p-5 flex flex-col ${
                    isCurrent
                      ? "border-brand-500 ring-1 ring-brand-500"
                      : "border-gray-100 dark:border-gray-700"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-bold text-gray-900 dark:text-white">{plan.label}</h3>
                    {isCurrent && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-500 text-white">
                        Gói hiện tại
                      </span>
                    )}
                  </div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mb-4">{plan.priceLabel}</p>
                  <ul className="space-y-2 mb-5 flex-1">
                    {(PLAN_FEATURES[plan.id] ?? []).map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <span className="text-emerald-500 mt-0.5">✓</span>
                        {f}
                      </li>
                    ))}
                  </ul>
                  {!isCurrent && (
                    <button
                      onClick={() => switchPlan(plan.id)}
                      disabled={switching !== null}
                      className={`w-full py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 ${
                        isPro
                          ? "bg-brand-500 text-white hover:bg-brand-600"
                          : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600"
                      }`}
                    >
                      {switching === plan.id ? "Đang xử lý..." : isPro ? "Nâng cấp lên Pro" : "Chuyển về Free"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-gray-400">
            * Trong phạm vi chuyên đề, thao tác đổi gói là mô phỏng (không qua cổng thanh toán).
            Kiến trúc đã sẵn sàng để gắn cổng thanh toán thật (VNPay/Stripe) ở bước cập nhật gói.
          </p>
        </div>
      )}
    </div>
  );
}
