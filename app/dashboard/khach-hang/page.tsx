"use client";

import { useState, useEffect } from "react";
import { useShop } from "@/FRONTEND/context/ShopContext";

interface Customer {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  tag: string;
  total_orders: number;
  total_spent: number;
  last_order_at: string | null;
  created_at: string;
}

const TAG_COLORS: Record<string, string> = {
  VIP: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  "Thường xuyên": "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  Mới: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400",
};

function formatVND(amount: number) {
  return amount.toLocaleString("vi-VN") + "đ";
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
}

export default function KhachHang() {
  const { selectedShopId } = useShop();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState("Tất cả");

  useEffect(() => {
    if (!selectedShopId) return;
    const token = getToken();
    const params = new URLSearchParams({ shop: selectedShopId });
    if (search) params.set("search", search);
    if (tagFilter !== "Tất cả") params.set("tag", tagFilter);

    setLoading(true);
    fetch(`/api/customers?${params}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => r.json())
      .then(({ customers: data }) => {
        setCustomers(data ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [selectedShopId, search, tagFilter]);

  const tags = ["Tất cả", "VIP", "Thường xuyên", "Mới"];

  return (
    <div className="h-full flex flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900 dark:text-white">Khách hàng</h1>
          <p className="text-gray-500 dark:text-gray-400 text-xs mt-0.5">
            {loading ? "Đang tải..." : `${customers.length} khách hàng trong hệ thống`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-700 rounded-lg px-3 py-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên, số điện thoại..."
              className="bg-transparent text-xs outline-none text-gray-700 dark:text-gray-200 w-44 placeholder-gray-400 dark:placeholder-gray-500" />
          </div>
        </div>
      </div>

      {/* Tag filter */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-6 py-2.5 flex items-center gap-1.5">
        {tags.map((tag) => (
          <button key={tag} onClick={() => setTagFilter(tag)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${tagFilter === tag ? "bg-blue-600 text-white" : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"}`}>
            {tag}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="text-center py-16 text-gray-400">Đang tải dữ liệu...</div>
        ) : customers.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-3xl mb-2">👥</p>
            <p className="text-sm">Chưa có khách hàng nào</p>
          </div>
        ) : (
          <table className="w-full bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden shadow-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700">
              <tr>
                {["Khách hàng", "Liên hệ", "Đơn hàng", "Chi tiêu", "Đơn cuối", "Phân loại"].map((h) => (
                  <th key={h} className="text-left text-[11px] font-semibold text-gray-500 dark:text-gray-400 px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-brand-500 flex items-center justify-center text-white font-bold text-sm shrink-0">
                        {c.name.charAt(0).toUpperCase()}
                      </div>
                      <p className="text-xs font-medium text-gray-900 dark:text-white">{c.name}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-xs text-gray-700 dark:text-gray-300">{c.phone ?? "—"}</p>
                    <p className="text-[10px] text-gray-400 dark:text-gray-500">{c.email ?? ""}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-semibold text-gray-900 dark:text-white">{c.total_orders}</td>
                  <td className="px-4 py-3.5 text-xs font-bold text-gray-900 dark:text-white">{formatVND(c.total_spent)}</td>
                  <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400">{formatDate(c.last_order_at)}</td>
                  <td className="px-4 py-3.5">
                    <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${TAG_COLORS[c.tag] ?? TAG_COLORS["Mới"]}`}>
                      {c.tag}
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
