"use client";

import { useState, useEffect } from "react";
import { useShop } from "@/FRONTEND/context/ShopContext";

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

const STATUS_CONFIG: Record<string, { label: string; cls: string }> = {
  pending: { label: "Chờ xử lý", cls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400" },
  shipping: { label: "Đang giao", cls: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400" },
  completed: { label: "Hoàn thành", cls: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400" },
  cancelled: { label: "Đã huỷ", cls: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400" },
};

const CHANNEL_ICONS: Record<string, string> = { website: "🌐", zalo: "💙", facebook: "📘" };

function formatVND(amount: number) {
  return amount.toLocaleString("vi-VN") + "đ";
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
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

  return (
    <div className="h-full flex flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900 dark:text-white">Đơn hàng</h1>
          <p className="text-gray-500 dark:text-gray-400 text-xs mt-0.5">
            {loading ? "Đang tải..." : `${orders.length} đơn hàng`}
          </p>
        </div>
        <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-700 rounded-lg px-3 py-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm khách hàng, mã đơn..."
            className="bg-transparent text-xs outline-none text-gray-700 dark:text-gray-200 w-44 placeholder-gray-400 dark:placeholder-gray-500" />
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-6 py-2.5 flex items-center gap-1.5">
        {STATUS_TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${tab === t ? "bg-blue-600 text-white" : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="text-center py-16 text-gray-400">Đang tải dữ liệu...</div>
        ) : orders.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-3xl mb-2">📦</p>
            <p className="text-sm">Chưa có đơn hàng nào</p>
          </div>
        ) : (
          <table className="w-full bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden shadow-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700">
              <tr>
                {["Mã đơn", "Khách hàng", "Sản phẩm", "Giá trị", "Kênh", "Thời gian", "Trạng thái"].map((h) => (
                  <th key={h} className="text-left text-[11px] font-semibold text-gray-500 dark:text-gray-400 px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="px-4 py-3.5 text-xs font-mono font-medium text-gray-900 dark:text-white">{o.order_code}</td>
                  <td className="px-4 py-3.5">
                    <p className="text-xs font-medium text-gray-900 dark:text-white">{o.customer_name}</p>
                    {o.customer_phone && <p className="text-[10px] text-gray-400">{o.customer_phone}</p>}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-gray-300 max-w-45 truncate">{o.items}</td>
                  <td className="px-4 py-3.5 text-xs font-bold text-gray-900 dark:text-white">{formatVND(o.amount)}</td>
                  <td className="px-4 py-3.5 text-sm">{CHANNEL_ICONS[o.channel] ?? "🌐"}</td>
                  <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">{formatDate(o.created_at)}</td>
                  <td className="px-4 py-3.5">
                    <span className={`text-[10px] font-semibold px-2 py-1 rounded-full whitespace-nowrap ${(STATUS_CONFIG[o.status] ?? STATUS_CONFIG.pending).cls}`}>
                      {(STATUS_CONFIG[o.status] ?? STATUS_CONFIG.pending).label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
