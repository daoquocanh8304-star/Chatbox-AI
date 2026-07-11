"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useShop } from "@/FRONTEND/context/ShopContext";
import { AnimatedNumber, TrendChart, HourlyChart, ConversionDonut, TrendPoint } from "@/FRONTEND/components/dashboard/Charts";
import { Reveal, Card, Badge, EmptyState, Ic } from "@/FRONTEND/components/ui/kit";

/* ============================================================
 * Báo cáo & phân tích — số liệu THẬT của cửa hàng đang chọn.
 * Khác với trang Tổng quan (cố định 30 ngày): trang này xoay
 * quanh KHOẢNG THỜI GIAN chọn được (7/14/30 ngày) + các chỉ số
 * tổng hợp theo kỳ mà trang tổng quan không có.
 * Dùng lại kit + Charts để đồng bộ ngôn ngữ thiết kế toàn app.
 * ============================================================ */

const RANGES = [
  { label: "7 ngày", days: 7 },
  { label: "14 ngày", days: 14 },
  { label: "30 ngày", days: 30 },
] as const;
type Range = (typeof RANGES)[number];

type Tone = "cyan" | "green" | "yellow" | "red" | "blue" | "neutral";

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
}

const ORDER_STATUS: Record<string, { label: string; tone: Tone }> = {
  completed: { label: "Thành công", tone: "green" },
  success: { label: "Thành công", tone: "green" },
  paid: { label: "Đã thanh toán", tone: "green" },
  shipping: { label: "Đang giao", tone: "blue" },
  pending: { label: "Chờ xử lý", tone: "yellow" },
  cancelled: { label: "Đã huỷ", tone: "red" },
};
const CHANNEL_LABEL: Record<string, string> = {
  web: "Website", website: "Website", facebook: "Facebook", messenger: "Messenger",
  zalo: "Zalo", instagram: "Instagram", tiktok: "TikTok",
};

const IC = {
  revenue: (<><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></>),
  orders: (<><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></>),
  message: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  users: (<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>),
  calendar: (<><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></>),
  clock: (<><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>),
  spark: <path d="M13 2 3 14h7v8l10-12h-7z" />,
  price: (<><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></>),
  doc: (<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></>),
  cart: (<><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></>),
  chat: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  bolt: <path d="M13 2 3 14h7v8l10-12h-7z" />,
  chevron: <polyline points="9 18 15 12 9 6" />,
};

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
}
function vnd(n: number) {
  return n.toLocaleString("vi-VN") + "đ";
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

function TrendBadge({ value }: { value: number }) {
  const up = value > 0, flat = value === 0;
  const tone: Tone = flat ? "neutral" : up ? "green" : "red";
  return (
    <Badge tone={tone}>
      {!flat && <Ic d={<polyline points="18 15 12 9 6 15" />} size={9} className={up ? "" : "rotate-180"} />}
      {Math.abs(value)}%
    </Badge>
  );
}

/* Segmented control chọn khoảng thời gian — viên trượt bằng layoutId */
function RangeSwitch({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  const reduce = useReducedMotion();
  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white p-1 shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
      {RANGES.map((r) => {
        const active = r.days === value.days;
        return (
          <button
            key={r.days}
            onClick={() => onChange(r)}
            className="relative rounded-full px-3.5 py-1.5 text-xs font-semibold outline-none transition-colors"
          >
            {active && (
              <motion.span
                layoutId="range-pill"
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 480, damping: 34, mass: 0.7 }}
                className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 shadow-sm shadow-cyan-500/25"
              />
            )}
            <span className={`relative ${active ? "text-white" : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"}`}>
              {r.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function BaoCao() {
  const { selectedShopId } = useShop();
  const [range, setRange] = useState<Range>(RANGES[0]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!selectedShopId) return;
    setLoading(true);
    setStats(null);
    const token = getToken();
    fetch(`/api/stats?shop=${selectedShopId}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { setStats(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [selectedShopId]);

  // Chuỗi ngày theo kỳ đang chọn + các tổng hợp thật rút ra từ đó
  const daily = stats?.daily.slice(-range.days) ?? [];
  const totalConv = daily.reduce((s, d) => s + d.conversations, 0);
  const totalMsg = daily.reduce((s, d) => s + d.messages, 0);
  const avgConv = daily.length ? Math.round((totalConv / daily.length) * 10) / 10 : 0;
  const peakDay = daily.reduce<TrendPoint | null>((best, d) => (!best || d.conversations > best.conversations ? d : best), null);
  const peakHour = (stats?.hourly ?? []).reduce((b, h) => (h.count > b.count ? h : b), { hour: 0, count: 0 });
  const hasActivity = daily.some((d) => d.conversations > 0 || d.messages > 0);

  const kpis = stats?.kpis;
  const KPI_CARDS = [
    { label: "Doanh thu (tháng này)", value: kpis?.revenue ?? 0, trend: kpis?.revenue_trend ?? 0, fmt: vnd, icon: IC.revenue },
    { label: "Đơn thành công (tháng này)", value: kpis?.success_orders ?? 0, trend: kpis?.orders_trend ?? 0, fmt: (n: number) => n.toLocaleString("vi-VN"), icon: IC.orders },
    { label: "Tin nhắn (tháng này)", value: kpis?.messages_month ?? 0, trend: kpis?.messages_trend ?? 0, fmt: (n: number) => n.toLocaleString("vi-VN"), icon: IC.message },
    { label: "Hội thoại (tháng này)", value: kpis?.conversations_month ?? 0, trend: kpis?.conversations_trend ?? 0, fmt: (n: number) => n.toLocaleString("vi-VN"), icon: IC.users },
  ];

  return (
    <div className="relative">
      {/* Quầng sáng nền blue/cyan — đồng bộ landing + dashboard */}
      <div aria-hidden className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl dark:bg-cyan-400/15" />
      <div aria-hidden className="pointer-events-none absolute top-52 -left-24 h-60 w-60 rounded-full bg-blue-500/5 blur-3xl dark:bg-blue-500/10" />

      {/* Header + chọn kỳ */}
      <Reveal className="relative mb-6 flex flex-wrap items-end justify-between gap-3" once={false}>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">Báo cáo &amp; phân tích</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Số liệu thật của cửa hàng đang chọn · {range.label} gần nhất
          </p>
        </div>
        <RangeSwitch value={range} onChange={setRange} />
      </Reveal>

      {/* KPI tháng này */}
      <div className="relative mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KPI_CARDS.map((c, i) => (
          <Reveal key={c.label} index={i}>
            <Card hover className="group relative overflow-hidden p-5">
              <div aria-hidden className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-blue-500/10 to-cyan-400/10 opacity-60 blur-2xl transition-opacity group-hover:opacity-100" />
              <div className="relative mb-4 flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{c.label}</span>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-600/10 dark:bg-cyan-400/10 dark:text-cyan-300 dark:ring-cyan-400/20">
                  <Ic d={c.icon} size={17} />
                </span>
              </div>
              <p className="relative text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                {stats ? <AnimatedNumber value={c.value} format={c.fmt} /> : <span className="text-gray-300 dark:text-gray-600">—</span>}
              </p>
              <div className="relative mt-2 flex items-center gap-1.5">
                {stats && <TrendBadge value={c.trend} />}
                <span className="text-[11px] text-gray-400 dark:text-gray-500">so với tháng trước</span>
              </div>
            </Card>
          </Reveal>
        ))}
      </div>

      {/* Biểu đồ xu hướng theo kỳ (2/3) + chuyển đổi (1/3) */}
      <div className="relative mb-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Reveal className="lg:col-span-2" index={0}>
          <Card className="h-full p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-gray-900 dark:text-white">Hoạt động theo ngày</h2>
                <p className="text-[11px] text-gray-400 dark:text-gray-500">Tin nhắn &amp; hội thoại · {range.label} gần nhất</p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-medium">
                <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400"><span className="h-2.5 w-2.5 rounded-full bg-[#3b82f6]" />Tin nhắn</span>
                <span className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400"><span className="h-2.5 w-2.5 rounded-full bg-[#22d3ee]" />Hội thoại</span>
              </div>
            </div>

            {/* Tổng hợp theo kỳ — rút thật từ chuỗi ngày */}
            <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <StatChip icon={IC.message} label="Tổng tin nhắn" value={stats ? totalMsg.toLocaleString("vi-VN") : "—"} tone="blue" />
              <StatChip icon={IC.chat} label="Tổng hội thoại" value={stats ? totalConv.toLocaleString("vi-VN") : "—"} tone="cyan" />
              <StatChip icon={IC.spark} label="TB hội thoại/ngày" value={stats ? String(avgConv) : "—"} tone="neutral" />
              <StatChip icon={IC.calendar} label="Ngày cao điểm" value={stats && peakDay && peakDay.conversations > 0 ? `${peakDay.label} · ${peakDay.conversations}` : "—"} tone="neutral" />
            </div>

            {loading || !stats ? (
              <ChartSkeleton h={250} />
            ) : !hasActivity ? (
              <div className="grid h-[250px] place-items-center">
                <EmptyState icon={<Ic d={IC.chat} size={26} />} title="Chưa có hoạt động" desc={`Cửa hàng chưa có hội thoại nào trong ${range.label} gần nhất.`} />
              </div>
            ) : (
              <TrendChart data={daily} />
            )}
          </Card>
        </Reveal>

        <Reveal index={1}>
          <Card className="flex h-full flex-col p-5">
            <h2 className="mb-1 font-semibold text-gray-900 dark:text-white">Tỷ lệ chốt đơn</h2>
            <p className="mb-4 text-[11px] text-gray-400 dark:text-gray-500">Trên tổng đơn AI đã tạo</p>
            <div className="flex items-center justify-between gap-2">
              {loading || !stats ? <ChartSkeleton h={140} /> : <ConversionDonut success={stats.conversion.success} total={stats.conversion.total} />}
              <div className="space-y-2.5 text-xs">
                <LegendRow color="bg-cyan-400" label="Thành công" value={stats?.conversion.success ?? 0} />
                <LegendRow color="bg-gray-300 dark:bg-gray-600" label="Đang xử lý" value={stats?.conversion.pending ?? 0} />
                <LegendRow color="bg-blue-500" label="Tổng đơn" value={stats?.conversion.total ?? 0} />
              </div>
            </div>
            <div className="mt-auto border-t border-gray-100 pt-4 dark:border-white/8">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs text-gray-600 dark:text-gray-300">AI tự xử lý hội thoại</span>
                <span className="text-sm font-bold text-gray-900 dark:text-white">{stats?.resolution_rate ?? 0}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-white/[0.06]">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                  initial={{ width: 0 }}
                  animate={{ width: `${stats?.resolution_rate ?? 0}%` }}
                  transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>
          </Card>
        </Reveal>
      </div>

      {/* Khung giờ + việc cần xử lý */}
      <div className="relative mb-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Reveal className="lg:col-span-2" index={0}>
          <Card className="h-full p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-gray-900 dark:text-white">Khung giờ khách nhắn nhiều</h2>
                <p className="text-[11px] text-gray-400 dark:text-gray-500">Hội thoại hôm nay theo từng giờ</p>
              </div>
              {stats && peakHour.count > 0 && (
                <Badge tone="cyan">
                  <Ic d={IC.clock} size={10} />
                  Cao điểm {String(peakHour.hour).padStart(2, "0")}h
                </Badge>
              )}
            </div>
            {loading || !stats ? (
              <ChartSkeleton h={150} />
            ) : peakHour.count === 0 ? (
              <div className="grid h-36 place-items-center text-sm text-gray-400 dark:text-gray-500">Hôm nay chưa có hội thoại nào.</div>
            ) : (
              <>
                <HourlyChart data={stats.hourly} />
                <div className="mt-1.5 flex justify-between px-0.5 text-[10px] text-gray-400 dark:text-gray-500">
                  <span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>23h</span>
                </div>
              </>
            )}
          </Card>
        </Reveal>

        <Reveal index={1}>
          <Card className="h-full overflow-hidden">
            <div className="border-b border-gray-100 px-5 py-4 dark:border-white/8">
              <h2 className="font-semibold text-gray-900 dark:text-white">Việc cần xử lý</h2>
              <p className="text-[11px] text-gray-400 dark:text-gray-500">Điểm cần bạn chú ý</p>
            </div>
            <div className="p-2">
              <TaskRow href="/dashboard/hoi-thoai" tone="yellow" count={stats?.tasks.pending_conversations ?? 0} icon={IC.chat} label="Hội thoại đang chờ" />
              <TaskRow href="/dashboard/khach-hang" tone="blue" count={stats?.tasks.leads ?? 0} icon={IC.users} label="Khách tiềm năng (Mới)" />
              <TaskRow href="/dashboard/san-pham" tone="cyan" count={stats?.tasks.products_no_price ?? 0} icon={IC.price} label="Sản phẩm chưa có giá" />
              <TaskRow href="/dashboard/san-pham" tone="neutral" count={stats?.tasks.products_short_desc ?? 0} icon={IC.doc} label="Mô tả sản phẩm quá ngắn" />
            </div>
          </Card>
        </Reveal>
      </div>

      {/* Đơn hàng gần đây — đầy đủ trạng thái + kênh */}
      <Reveal className="relative" index={0}>
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-white/8">
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">Đơn hàng gần đây</h2>
              <p className="text-[11px] text-gray-400 dark:text-gray-500">Đơn do AI chốt, mới nhất trước</p>
            </div>
            <Link href="/dashboard/don-hang" className="group inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-cyan-300 dark:hover:text-cyan-200">
              Xem tất cả <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
          </div>
          {loading || !stats ? (
            <div className="space-y-2 p-5">
              {[0, 1, 2, 3].map((i) => <div key={i} className="shimmer-track h-10 w-full rounded-lg bg-gray-100 dark:bg-white/[0.04]" />)}
            </div>
          ) : stats.recent_orders.length === 0 ? (
            <EmptyState icon={<Ic d={IC.cart} size={26} />} title="Chưa có đơn hàng nào" desc="Đơn hàng do AI chốt sẽ xuất hiện tại đây." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase tracking-wide text-gray-400 dark:text-gray-500">
                  <tr className="border-b border-gray-50 dark:border-white/8">
                    <th className="px-5 py-3 font-medium">Sản phẩm / Mã đơn</th>
                    <th className="px-5 py-3 font-medium">Kênh</th>
                    <th className="px-5 py-3 font-medium">Ngày</th>
                    <th className="px-5 py-3 font-medium">Giá trị</th>
                    <th className="px-5 py-3 font-medium">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent_orders.map((o) => {
                    const s = ORDER_STATUS[o.status] ?? ORDER_STATUS.pending;
                    return (
                      <tr key={o.order_code} className="border-b border-gray-50 transition-colors last:border-0 hover:bg-gray-50 dark:border-white/[0.06] dark:hover:bg-white/[0.03]">
                        <td className="px-5 py-3">
                          <p className="font-medium text-gray-900 dark:text-white">{o.items || "—"}</p>
                          <p className="text-[11px] text-gray-400 dark:text-gray-500">{o.order_code} · {o.customer_name}</p>
                        </td>
                        <td className="px-5 py-3 text-gray-500 dark:text-gray-400">{CHANNEL_LABEL[o.channel] ?? o.channel ?? "—"}</td>
                        <td className="px-5 py-3 text-gray-500 dark:text-gray-400">{fmtDate(o.created_at)}</td>
                        <td className="px-5 py-3 font-semibold text-gray-900 dark:text-white">{vnd(o.amount)}</td>
                        <td className="px-5 py-3"><Badge tone={s.tone}>{s.label}</Badge></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </Reveal>
    </div>
  );
}

function StatChip({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: string; tone: Tone }) {
  const ring: Record<Tone, string> = {
    cyan: "text-cyan-600 dark:text-cyan-300",
    blue: "text-blue-600 dark:text-blue-300",
    green: "text-emerald-600 dark:text-emerald-300",
    yellow: "text-amber-600 dark:text-amber-300",
    red: "text-rose-600 dark:text-rose-300",
    neutral: "text-gray-500 dark:text-gray-400",
  };
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50/60 px-3 py-2.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
      <div className={`mb-1 flex items-center gap-1.5 text-[10px] font-medium ${ring[tone]}`}>
        <Ic d={icon} size={12} />
        <span className="truncate text-gray-400 dark:text-gray-500">{label}</span>
      </div>
      <p className="text-sm font-bold text-gray-900 dark:text-white">{value}</p>
    </div>
  );
}

function LegendRow({ color, label, value }: { color: string; label: string; value: string | number }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
      <span className="text-gray-500 dark:text-gray-400">{label}</span>
      <b className="text-gray-900 dark:text-white">{value}</b>
    </div>
  );
}

function TaskRow({ href, tone, icon, label, count }: { href: string; tone: Tone; icon: React.ReactNode; label: string; count: number }) {
  const chip: Record<Tone, string> = {
    cyan: "bg-cyan-50 text-cyan-600 dark:bg-cyan-400/10 dark:text-cyan-300",
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-400/10 dark:text-blue-300",
    green: "bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300",
    yellow: "bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300",
    red: "bg-rose-50 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300",
    neutral: "bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-300",
  };
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-xl p-3 transition-colors hover:bg-gray-50 dark:hover:bg-white/[0.04]">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${chip[tone]}`}>
        <Ic d={icon} size={15} />
      </span>
      <span className="flex-1 text-xs font-medium text-gray-700 group-hover:text-gray-900 dark:text-gray-300 dark:group-hover:text-white">{label}</span>
      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-600 dark:bg-white/10 dark:text-gray-200">{count}</span>
      <Ic d={IC.chevron} size={14} className="text-gray-400 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

function ChartSkeleton({ h }: { h: number }) {
  return <div className="shimmer-track w-full rounded-xl bg-gray-100 dark:bg-white/[0.04]" style={{ height: h }} />;
}
