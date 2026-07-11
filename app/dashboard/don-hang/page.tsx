"use client";

import { useState, useEffect } from "react";
import { useShop } from "@/FRONTEND/context/ShopContext";
import { EmptyState, Ic, TagPicker, type PickerOption } from "@/FRONTEND/components/ui/kit";

interface Order {
  id: string;
  order_code: string;
  customer_name: string;
  customer_phone: string | null;
  items: string;
  amount: number;
  status: string;
  channel: string;
  created_at: string;
}

const STATUS_TABS = ["Tất cả", "Chờ xử lý", "Đang giao", "Hoàn thành", "Đã huỷ"] as const;

const STATUS_MAP: Record<string, string> = {
  "Chờ xử lý": "pending",
  "Đang giao": "shipping",
  "Hoàn thành": "completed",
  "Đã huỷ": "cancelled",
};

type Tone = "cyan" | "green" | "yellow" | "red" | "blue" | "neutral";
const STATUS_CONFIG: Record<string, { label: string; tone: Tone; dot: string }> = {
  pending: { label: "Chờ xử lý", tone: "yellow", dot: "bg-amber-400" },
  shipping: { label: "Đang giao", tone: "blue", dot: "bg-blue-400" },
  completed: { label: "Hoàn thành", tone: "green", dot: "bg-emerald-400" },
  cancelled: { label: "Đã huỷ", tone: "red", dot: "bg-rose-400" },
};
// Thứ tự hiển thị trong menu đổi trạng thái (đúng vòng đời đơn)
const STATUS_FLOW = ["pending", "shipping", "completed", "cancelled"] as const;

const CHANNEL_ICONS: Record<string, string> = { website: "🌐", zalo: "💙", facebook: "📘" };

const IC = {
  search: (<><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>),
  box: (<><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" /></>),
};

function formatVND(amount: number) {
  return amount.toLocaleString("vi-VN") + "đ";
}
function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
}

/* ---------- Đổi trạng thái ngay trên dòng đơn (dùng TagPicker chung) ---------- */
const STATUS_OPTIONS: PickerOption[] = STATUS_FLOW.map((s) => ({
  value: s,
  label: STATUS_CONFIG[s].label,
  dot: STATUS_CONFIG[s].dot,
  tone: STATUS_CONFIG[s].tone,
}));

function StatusSelect({
  order, onChanged,
}: {
  order: Order;
  onChanged: (id: string, status: string) => void;
}) {
  const [saving, setSaving] = useState(false);

  async function pick(status: string) {
    setSaving(true);
    const token = getToken();
    const res = await fetch(`/api/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ status }),
    }).catch(() => null);
    setSaving(false);
    if (res?.ok) {
      onChanged(order.id, status);
    } else {
      const data = await res?.json().catch(() => ({}));
      window.alert(data?.error ?? "Không thể đổi trạng thái, thử lại sau.");
    }
  }

  return (
    <TagPicker
      value={order.status}
      options={STATUS_OPTIONS}
      heading="Chuyển trạng thái"
      saving={saving}
      onPick={pick}
      title="Đổi trạng thái đơn"
    />
  );
}

export default function DonHang() {
  const { selectedShopId } = useShop();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<typeof STATUS_TABS[number]>("Tất cả");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!selectedShopId) return;
    const token = getToken();
    const params = new URLSearchParams({ shop: selectedShopId });
    const statusVal = STATUS_MAP[tab];
    if (statusVal) params.set("status", statusVal);
    if (search) params.set("search", search);

    setLoading(true);
    fetch(`/api/orders?${params}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => r.json())
      .then(({ orders: data }) => {
        setOrders(data ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [selectedShopId, tab, search]);

  // Sau khi đổi trạng thái: cập nhật tại chỗ; nếu tab đang lọc mà đơn
  // không còn khớp thì rút dòng đó khỏi danh sách.
  function handleStatusChanged(id: string, status: string) {
    const tabStatus = STATUS_MAP[tab];
    setOrders((prev) =>
      tabStatus && tabStatus !== status
        ? prev.filter((o) => o.id !== id)
        : prev.map((o) => (o.id === id ? { ...o, status } : o))
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-white/[0.02] dark:shadow-none">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-6 py-4 dark:border-white/8">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-gray-900 dark:text-white">Đơn hàng</h1>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            {loading ? "Đang tải..." : `${orders.length} đơn hàng · bấm vào trạng thái để chuyển`}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 transition focus-within:border-cyan-400/40 focus-within:ring-2 focus-within:ring-cyan-400/20 dark:border-white/10 dark:bg-white/[0.03]">
          <Ic d={IC.search} size={14} className="text-gray-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm khách hàng, mã đơn..."
            className="w-44 bg-transparent text-xs text-gray-700 outline-none placeholder-gray-400 dark:text-gray-200 dark:placeholder-gray-500" />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-gray-100 px-6 py-2.5 no-scrollbar dark:border-white/8">
        {STATUS_TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
              tab === t
                ? "bg-gradient-to-r from-blue-500 to-cyan-400 text-white shadow-sm shadow-cyan-500/20"
                : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
            }`}>
            {t}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3, 4].map((i) => <div key={i} className="shimmer-track h-14 rounded-xl bg-gray-100 dark:bg-white/[0.04]" />)}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<Ic d={IC.box} size={26} />}
            title="Chưa có đơn hàng nào"
            desc="Đơn do AI chốt trong hội thoại sẽ tự xuất hiện tại đây."
          />
        ) : (
          <div className="rounded-xl border border-gray-100 dark:border-white/8">
            <table className="w-full">
              <thead className="border-b border-gray-100 bg-gray-50 dark:border-white/8 dark:bg-white/[0.03]">
                <tr>
                  {["Mã đơn", "Khách hàng", "Sản phẩm", "Giá trị", "Kênh", "Thời gian", "Trạng thái"].map((h, i, arr) => (
                    <th key={h} className={`px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 ${i === 0 ? "rounded-tl-xl" : ""} ${i === arr.length - 1 ? "rounded-tr-xl" : ""}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-white/[0.06]">
                {orders.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-white/[0.03]">
                    <td className="px-4 py-3.5 font-mono text-xs font-medium text-gray-900 dark:text-white">{o.order_code}</td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-medium text-gray-900 dark:text-white">{o.customer_name}</p>
                      {o.customer_phone && <p className="text-[10px] text-gray-400 dark:text-gray-500">{o.customer_phone}</p>}
                    </td>
                    <td className="max-w-45 truncate px-4 py-3.5 text-xs text-gray-600 dark:text-gray-300">{o.items}</td>
                    <td className="px-4 py-3.5 text-xs font-bold text-gray-900 dark:text-white">{formatVND(o.amount)}</td>
                    <td className="px-4 py-3.5 text-sm">{CHANNEL_ICONS[o.channel] ?? "🌐"}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400">{formatDate(o.created_at)}</td>
                    <td className="px-4 py-3.5">
                      <StatusSelect order={o} onChanged={handleStatusChanged} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
