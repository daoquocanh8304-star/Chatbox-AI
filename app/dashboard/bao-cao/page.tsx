"use client";

import { useState, useEffect } from "react";
import { useShop } from "@/FRONTEND/context/ShopContext";

const RANGES = [
  { label: "7 ngày", days: 7 },
  { label: "14 ngày", days: 14 },
  { label: "30 ngày", days: 30 },
] as const;

interface DailyPoint { label: string; conversations: number; messages: number }
interface Stats {
  kpis: {
    revenue: number; revenue_trend: number;
    messages_month: number; messages_trend: number;
    conversations_month: number; conversations_trend: number;
    success_orders: number; orders_trend: number;
  };
  daily: DailyPoint[];
  conversion: { success: number; pending: number; total: number };
  resolution_rate: number;
  recent_orders: { order_code: string; customer_name: string; amount: number; status: string }[];
  tasks: { pending_conversations: number };
}

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
}

function formatVND(n: number) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return Math.round(n / 1_000) + "K";
  return String(n);
}

function trendBadge(pct: number) {
  const up = pct >= 0;
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${up ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/40" : "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/40"}`}>
      {up ? "+" : ""}{pct}%
    </span>
  );
}

export default function BaoCao() {
  const { selectedShopId } = useShop();
  const [range, setRange] = useState<typeof RANGES[number]>(RANGES[0]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!selectedShopId) return;
    setLoading(true);
    const token = getToken();
    fetch(`/api/stats?shop=${selectedShopId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { setStats(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [selectedShopId]);

  const daily = stats?.daily.slice(-range.days) ?? [];
  const maxVal = Math.max(1, ...daily.map((d) => Math.max(d.conversations, d.messages)));

  const kpiCards = stats ? [
    { label: "Tin nhắn (tháng này)", value: String(stats.kpis.messages_month), trend: stats.kpis.messages_trend, icon: "💬" },
    { label: "Hội thoại (tháng này)", value: String(stats.kpis.conversations_month), trend: stats.kpis.conversations_trend, icon: "🗨️" },
    { label: "Đơn thành công", value: String(stats.kpis.success_orders), trend: stats.kpis.orders_trend, icon: "📦" },
    { label: "Doanh thu (tháng này)", value: formatVND(stats.kpis.revenue) + "đ", trend: stats.kpis.revenue_trend, icon: "💰" },
  ] : [];

  return (
    <div className="h-full overflow-y-auto bg-gray-50 dark:bg-gray-900 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Báo cáo</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">Số liệu thật của cửa hàng đang chọn</p>
        </div>
        <div className="flex items-center gap-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-1">
          {RANGES.map((r) => (
            <button key={r.label} onClick={() => setRange(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${range.label === r.label ? "bg-blue-600 text-white" : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"}`}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Đang tải số liệu...</div>
      ) : !stats ? (
        <div className="text-center py-16 text-gray-400">Chưa có dữ liệu.</div>
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            {kpiCards.map((s) => (
              <div key={s.label} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xl">{s.icon}</span>
                  {trendBadge(s.trend)}
                </div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{s.value}</p>
                <p className="text-gray-500 dark:text-gray-400 text-xs mt-1">{s.label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-5">
            {/* Bar chart: hội thoại + tin nhắn theo ngày */}
            <div className="col-span-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-5">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-semibold text-gray-900 dark:text-white">Hoạt động {range.days} ngày gần nhất</h2>
                <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-blue-500 inline-block" />Hội thoại</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-green-400 inline-block" />Tin nhắn</span>
                </div>
              </div>
              {daily.every((d) => d.conversations === 0 && d.messages === 0) ? (
                <div className="h-40 flex items-center justify-center text-sm text-gray-400">Chưa có hoạt động trong khoảng này.</div>
              ) : (
                <div className="flex items-end gap-1.5 h-40">
                  {daily.map((d, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                      <div className="w-full flex items-end justify-center gap-0.5" style={{ height: "120px" }}>
                        <div className="flex-1 bg-blue-500 rounded-t-sm" style={{ height: `${(d.conversations / maxVal) * 100}%` }} title={`${d.conversations} hội thoại`} />
                        <div className="flex-1 bg-green-400 rounded-t-sm" style={{ height: `${(d.messages / maxVal) * 100}%` }} title={`${d.messages} tin nhắn`} />
                      </div>
                      <span className="text-[9px] text-gray-400 dark:text-gray-500">{d.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Hiệu suất AI + đơn hàng */}
            <div className="space-y-5">
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-5">
                <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Hiệu suất AI</h2>
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-gray-600 dark:text-gray-300">Tỷ lệ hội thoại đã xử lý</span>
                      <span className="text-sm font-bold text-gray-900 dark:text-white">{stats.resolution_rate}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div className="h-full bg-green-500 rounded-full" style={{ width: `${stats.resolution_rate}%` }} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-600 dark:text-gray-300">Hội thoại chờ xử lý</span>
                    <span className="font-bold text-orange-600 dark:text-orange-400">{stats.tasks.pending_conversations}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-5">
                <h2 className="font-semibold text-gray-900 dark:text-white mb-3">Đơn hàng</h2>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-gray-600 dark:text-gray-300">Thành công</span>
                  <span className="font-bold text-green-600 dark:text-green-400">{stats.conversion.success}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-600 dark:text-gray-300">Đang xử lý</span>
                  <span className="font-bold text-yellow-600 dark:text-yellow-400">{stats.conversion.pending}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Đơn hàng gần đây */}
          <div className="mt-5 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Đơn hàng gần đây</h2>
            {stats.recent_orders.length === 0 ? (
              <p className="text-xs text-gray-400">Chưa có đơn hàng nào.</p>
            ) : (
              <div className="space-y-2">
                {stats.recent_orders.map((o) => (
                  <div key={o.order_code} className="flex items-center justify-between text-xs py-2 border-b border-gray-50 dark:border-gray-700 last:border-0">
                    <span className="font-mono font-medium text-gray-900 dark:text-white">{o.order_code}</span>
                    <span className="text-gray-600 dark:text-gray-300 flex-1 px-3 truncate">{o.customer_name}</span>
                    <span className="font-bold text-gray-900 dark:text-white">{formatVND(o.amount)}đ</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
