"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useCurrentUser } from "@/FRONTEND/hooks/use-current-user";
import { useShop } from "@/FRONTEND/context/ShopContext";
import { AnimatedNumber, TrendChart, HourlyChart, ConversionDonut, TrendPoint } from "@/FRONTEND/components/dashboard/Charts";

interface RecentConv {
  id: string;
  customer_name: string;
  status: string;
  messages: { role: string; content: string }[];
  updated_at: string;
  channel: string;
}
interface Order {
  order_code: string; customer_name: string; items: string;
  amount: number; status: string; created_at: string; channel: string;
}
interface Stats {
  kpis: {
    revenue: number; revenue_trend: number;
    success_orders: number; orders_trend: number;
    messages_month: number; messages_trend: number;
    conversations_month: number; conversations_trend: number;
  };
  daily: TrendPoint[];
  hourly: { hour: number; count: number }[];
  conversion: { success: number; pending: number; total: number };
  resolution_rate: number;
  recent_orders: Order[];
  tasks: { pending_conversations: number; leads: number; products_no_price: number; products_short_desc: number };
  recent_conversations?: RecentConv[];
}

const STATUS_CONFIG: Record<string, { label: string; cls: string }> = {
  resolved: { label: "Đã giải quyết", cls: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400" },
  pending: { label: "Đang xử lý", cls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400" },
  handoff: { label: "Chuyển nhân viên", cls: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400" },
};
const ORDER_STATUS: Record<string, { label: string; cls: string }> = {
  completed: { label: "Thành công", cls: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400" },
  shipping: { label: "Đang giao", cls: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400" },
  pending: { label: "Chờ xử lý", cls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400" },
  cancelled: { label: "Đã huỷ", cls: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400" },
};

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
}
function vnd(n: number) {
  return n.toLocaleString("vi-VN") + "đ";
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}
function relativeTime(dateStr: string) {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return "vừa xong";
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  return `${Math.floor(diff / 86400)} ngày trước`;
}

function TrendBadge({ value }: { value: number }) {
  const up = value > 0, flat = value === 0;
  const cls = flat ? "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400"
    : up ? "bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400"
    : "bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400";
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${cls}`}>
      {!flat && (
        <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={up ? "" : "rotate-180"}>
          <polyline points="18 15 12 9 6 15" />
        </svg>
      )}
      {Math.abs(value)}%
    </span>
  );
}

export default function DashboardHome() {
  const user = useCurrentUser();
  const { selectedShopId } = useShop();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    if (!selectedShopId) return;
    setStats(null);
    const token = getToken();
    fetch(`/api/stats?shop=${selectedShopId}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setStats(d))
      .catch(() => {});
  }, [selectedShopId]);

  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);

  const kpis = stats?.kpis;
  const KPI_CARDS = [
    { label: "Doanh thu", value: kpis?.revenue ?? 0, trend: kpis?.revenue_trend ?? 0, fmt: vnd, grad: "from-blue-500 to-indigo-500",
      icon: <><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></> },
    { label: "Đơn hàng thành công", value: kpis?.success_orders ?? 0, trend: kpis?.orders_trend ?? 0, fmt: (n: number) => n.toLocaleString("vi-VN"), grad: "from-emerald-500 to-teal-500",
      icon: <><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></> },
    { label: "Tin nhắn mới", value: kpis?.messages_month ?? 0, trend: kpis?.messages_trend ?? 0, fmt: (n: number) => n.toLocaleString("vi-VN"), grad: "from-violet-500 to-purple-500",
      icon: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /> },
    { label: "Cuộc hội thoại", value: kpis?.conversations_month ?? 0, trend: kpis?.conversations_trend ?? 0, fmt: (n: number) => n.toLocaleString("vi-VN"), grad: "from-pink-500 to-rose-500",
      icon: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></> },
  ];

  return (
    <div className="relative h-full overflow-y-auto bg-gray-50 dark:bg-gray-900 p-6">
      {/* glow nền */}
      <div className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-brand-500/10 blur-3xl dark:bg-brand-500/20" />
      <div className="pointer-events-none absolute top-40 -left-20 h-60 w-60 rounded-full bg-purple-400/10 blur-3xl" />

      {/* Header */}
      <div className="relative mb-6 flex flex-wrap items-end justify-between gap-3 animate-fade-up">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Tổng quan cửa hàng
          </h1>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
            Xin chào {user ? user.name : "..."} 👋 · Từ ngày {fmtDate(from.toISOString())} đến ngày {fmtDate(now.toISOString())}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-gray-600 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
          30 ngày qua
        </div>
      </div>

      {/* KPI cards */}
      <div className="relative mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KPI_CARDS.map((c, i) => (
          <div key={c.label}
            className="group relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg dark:border-gray-700 dark:bg-gray-800 animate-fade-up"
            style={{ animationDelay: `${i * 70}ms` }}>
            <div className={`absolute -right-6 -top-6 h-20 w-20 rounded-full bg-gradient-to-br ${c.grad} opacity-10 blur-xl transition-opacity group-hover:opacity-20`} />
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{c.label}</span>
              <span className={`grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br ${c.grad} text-white shadow-sm`}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{c.icon}</svg>
              </span>
            </div>
            <div className="flex items-end gap-2">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats ? <AnimatedNumber value={c.value} format={c.fmt} /> : "—"}
              </p>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5">
              {stats && <TrendBadge value={c.trend} />}
              <span className="text-[11px] text-gray-400 dark:text-gray-500">so với kỳ trước</span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="relative mb-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Xu hướng */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 lg:col-span-2 animate-fade-up" style={{ animationDelay: "120ms" }}>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">Xu hướng tin nhắn và hội thoại</h2>
              <p className="text-[11px] text-gray-400 dark:text-gray-500">Cập nhật theo ngày · 30 ngày gần nhất</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium">
              <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400"><span className="h-2.5 w-2.5 rounded-full bg-[#465fff]" />Tin nhắn</span>
              <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400"><span className="h-2.5 w-2.5 rounded-full bg-[#12b76a]" />Hội thoại</span>
            </div>
          </div>
          {stats ? <TrendChart data={stats.daily} /> : <ChartSkeleton h={250} />}
        </div>

        {/* Theo giờ + chuyển đổi */}
        <div className="flex flex-col gap-5">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 animate-fade-up" style={{ animationDelay: "190ms" }}>
            <h2 className="mb-1 font-semibold text-gray-900 dark:text-white">Phân tích theo giờ</h2>
            <p className="mb-3 text-[11px] text-gray-400 dark:text-gray-500">Hội thoại hôm nay theo khung giờ</p>
            {stats ? (
              <>
                <HourlyChart data={stats.hourly} />
                <div className="mt-1.5 flex justify-between px-0.5 text-[10px] text-gray-400">
                  <span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span>
                </div>
              </>
            ) : <ChartSkeleton h={150} />}
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 animate-fade-up" style={{ animationDelay: "260ms" }}>
            <h2 className="mb-3 font-semibold text-gray-900 dark:text-white">Tỷ lệ chuyển đổi</h2>
            <div className="flex items-center justify-between">
              {stats ? <ConversionDonut success={stats.conversion.success} total={stats.conversion.total} /> : <ChartSkeleton h={140} />}
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-orange-400" /><span className="text-gray-500 dark:text-gray-400">Thành công</span><b className="text-gray-900 dark:text-white">{stats?.conversion.success ?? 0}</b></div>
                <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-gray-200 dark:bg-gray-600" /><span className="text-gray-500 dark:text-gray-400">Đang chờ</span><b className="text-gray-900 dark:text-white">{stats?.conversion.pending ?? 0}</b></div>
                <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-green-400" /><span className="text-gray-500 dark:text-gray-400">AI giải quyết</span><b className="text-gray-900 dark:text-white">{stats?.resolution_rate ?? 0}%</b></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Giao dịch + việc cần xử lý */}
      <div className="relative grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Giao dịch gần đây */}
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800 lg:col-span-2 animate-fade-up" style={{ animationDelay: "120ms" }}>
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-700">
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">Giao dịch gần đây</h2>
              <p className="text-[11px] text-gray-400 dark:text-gray-500">Danh sách đơn hàng mới nhất</p>
            </div>
            <Link href="/dashboard/don-hang" className="text-xs font-medium text-brand-500 hover:underline">Xem tất cả →</Link>
          </div>
          {!stats ? (
            <div className="px-5 py-10 text-center text-sm text-gray-400">Đang tải...</div>
          ) : stats.recent_orders.length === 0 ? (
            <div className="px-5 py-14 text-center text-gray-400">
              <p className="mb-2 text-3xl">🛒</p>
              <p className="text-sm">Chưa có giao dịch nào</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase text-gray-400 dark:text-gray-500">
                  <tr className="border-b border-gray-50 dark:border-gray-700">
                    <th className="px-5 py-3 font-medium">Sản phẩm / Mã đơn</th>
                    <th className="px-5 py-3 font-medium">Ngày tạo</th>
                    <th className="px-5 py-3 font-medium">Giá trị</th>
                    <th className="px-5 py-3 font-medium">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent_orders.map((o) => {
                    const s = ORDER_STATUS[o.status] ?? ORDER_STATUS.pending;
                    return (
                      <tr key={o.order_code} className="border-b border-gray-50 transition-colors hover:bg-gray-50 dark:border-gray-700/60 dark:hover:bg-gray-700/40">
                        <td className="px-5 py-3">
                          <p className="font-medium text-gray-900 dark:text-white">{o.items}</p>
                          <p className="text-[11px] text-gray-400">{o.order_code} · {o.customer_name}</p>
                        </td>
                        <td className="px-5 py-3 text-gray-500 dark:text-gray-400">{fmtDate(o.created_at)}</td>
                        <td className="px-5 py-3 font-semibold text-gray-900 dark:text-white">{vnd(o.amount)}</td>
                        <td className="px-5 py-3"><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${s.cls}`}>{s.label}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Việc cần xử lý */}
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800 animate-fade-up" style={{ animationDelay: "190ms" }}>
          <div className="border-b border-gray-100 px-5 py-4 dark:border-gray-700">
            <h2 className="font-semibold text-gray-900 dark:text-white">Việc cần xử lý</h2>
            <p className="text-[11px] text-gray-400 dark:text-gray-500">Các tác vụ cần bạn chú ý</p>
          </div>
          <div className="divide-y divide-gray-50 p-2 dark:divide-gray-700/60">
            <TaskRow href="/dashboard/hoi-thoai" color="bg-yellow-100 text-yellow-600 dark:bg-yellow-900/40" count={stats?.tasks.pending_conversations ?? 0}
              icon={<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />} label="Hội thoại đang chờ xử lý" />
            <TaskRow href="/dashboard/khach-hang" color="bg-blue-100 text-blue-600 dark:bg-blue-900/40" count={stats?.tasks.leads ?? 0}
              icon={<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></>} label="Khách hàng tiềm năng (Mới)" />
            <TaskRow href="/dashboard/san-pham" color="bg-pink-100 text-pink-600 dark:bg-pink-900/40" count={stats?.tasks.products_no_price ?? 0}
              icon={<><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></>} label="Sản phẩm chưa có giá" />
            <TaskRow href="/dashboard/san-pham" color="bg-violet-100 text-violet-600 dark:bg-violet-900/40" count={stats?.tasks.products_short_desc ?? 0}
              icon={<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></>} label="Sản phẩm mô tả quá ngắn" />
          </div>
        </div>
      </div>

      {/* Hội thoại gần đây (đồng bộ theo cửa hàng đang chọn) */}
      <div className="relative mt-5 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800 animate-fade-up" style={{ animationDelay: "240ms" }}>
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-700">
          <h2 className="font-semibold text-gray-900 dark:text-white">Hội thoại gần đây</h2>
          <Link href="/dashboard/hoi-thoai" className="text-xs font-medium text-brand-500 hover:underline">Xem tất cả →</Link>
        </div>
        <div className="divide-y divide-gray-50 dark:divide-gray-700/60">
          {!stats ? (
            <div className="px-5 py-8 text-center text-sm text-gray-400">Đang tải...</div>
          ) : !stats.recent_conversations?.length ? (
            <div className="px-5 py-8 text-center text-sm text-gray-400">Chưa có hội thoại nào cho cửa hàng này</div>
          ) : stats.recent_conversations.map((c) => {
            const s = STATUS_CONFIG[c.status] ?? STATUS_CONFIG.pending;
            const last = c.messages.filter((m) => m.role === "user").at(-1)?.content ?? "Chưa có tin nhắn";
            return (
              <div key={c.id} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/40">
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700 dark:bg-brand-900/50 dark:text-brand-300">
                  {c.customer_name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-gray-900 dark:text-white">{c.customer_name}</p>
                  <p className="truncate text-xs text-gray-500 dark:text-gray-400">{last}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${s.cls}`}>{s.label}</span>
                <span className="shrink-0 text-[10px] text-gray-400">{relativeTime(c.updated_at)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function TaskRow({ href, color, icon, label, count }: { href: string; color: string; icon: React.ReactNode; label: string; count: number }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-xl p-3 transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/40">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${color}`}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{icon}</svg>
      </span>
      <span className="flex-1 text-xs font-medium text-gray-700 group-hover:text-gray-900 dark:text-gray-300 dark:group-hover:text-white">{label}</span>
      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-600 dark:bg-gray-700 dark:text-gray-300">{count}</span>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5"><polyline points="9 18 15 12 9 6" /></svg>
    </Link>
  );
}

function ChartSkeleton({ h }: { h: number }) {
  return <div className="shimmer-track w-full rounded-xl bg-gray-100 dark:bg-gray-700/50" style={{ height: h }} />;
}
