"use client";

import { useState, useEffect } from "react";
import { useShop } from "@/FRONTEND/context/ShopContext";
import { EmptyState, Ic, TagPicker, type PickerOption } from "@/FRONTEND/components/ui/kit";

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

// Phân loại khách: AI tạo khách mặc định "Mới"; chủ shop nâng loại thủ công
// dựa trên số đơn + chi tiêu hiển thị ngay trên bảng.
const TAG_OPTIONS: PickerOption[] = [
  { value: "Mới", label: "Mới", dot: "bg-emerald-400", tone: "green" },
  { value: "Thường xuyên", label: "Thường xuyên", dot: "bg-blue-400", tone: "blue" },
  { value: "VIP", label: "VIP", dot: "bg-cyan-300", tone: "cyan" },
];

const IC = {
  search: (<><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>),
  users: (<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>),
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

/* ---------- Đổi phân loại khách ngay trên dòng (TagPicker chung) ---------- */
function CustomerTagSelect({
  customer, onChanged,
}: {
  customer: Customer;
  onChanged: (id: string, tag: string) => void;
}) {
  const [saving, setSaving] = useState(false);

  async function pick(tag: string) {
    setSaving(true);
    const token = getToken();
    const res = await fetch(`/api/customers/${customer.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ tag }),
    }).catch(() => null);
    setSaving(false);
    if (res?.ok) {
      onChanged(customer.id, tag);
    } else {
      const data = await res?.json().catch(() => ({}));
      window.alert(data?.error ?? "Không thể đổi phân loại, thử lại sau.");
    }
  }

  return (
    <TagPicker
      value={customer.tag}
      options={TAG_OPTIONS}
      heading="Phân loại khách"
      saving={saving}
      onPick={pick}
      title="Đổi phân loại khách hàng"
    />
  );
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

  // Đổi loại xong: cập nhật tại chỗ; nếu đang lọc theo loại mà khách hết khớp
  // thì rút dòng khỏi danh sách cho đúng bộ lọc.
  function handleTagChanged(id: string, tag: string) {
    setCustomers((prev) =>
      tagFilter !== "Tất cả" && tagFilter !== tag
        ? prev.filter((c) => c.id !== id)
        : prev.map((c) => (c.id === id ? { ...c, tag } : c))
    );
  }

  const tags = ["Tất cả", "VIP", "Thường xuyên", "Mới"];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-white/[0.02] dark:shadow-none">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-6 py-4 dark:border-white/8">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-gray-900 dark:text-white">Khách hàng</h1>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            {loading ? "Đang tải..." : `${customers.length} khách hàng · bấm vào phân loại để nâng hạng`}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 transition focus-within:border-cyan-400/40 focus-within:ring-2 focus-within:ring-cyan-400/20 dark:border-white/10 dark:bg-white/[0.03]">
          <Ic d={IC.search} size={14} className="text-gray-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm tên, số điện thoại..."
            className="w-44 bg-transparent text-xs text-gray-700 outline-none placeholder-gray-400 dark:text-gray-200 dark:placeholder-gray-500" />
        </div>
      </div>

      {/* Tag filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-gray-100 px-6 py-2.5 no-scrollbar dark:border-white/8">
        {tags.map((tag) => (
          <button key={tag} onClick={() => setTagFilter(tag)}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
              tagFilter === tag
                ? "bg-gradient-to-r from-blue-500 to-cyan-400 text-white shadow-sm shadow-cyan-500/20"
                : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
            }`}>
            {tag}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3, 4].map((i) => <div key={i} className="shimmer-track h-14 rounded-xl bg-gray-100 dark:bg-white/[0.04]" />)}
          </div>
        ) : customers.length === 0 ? (
          <EmptyState
            icon={<Ic d={IC.users} size={26} />}
            title="Chưa có khách hàng nào"
            desc="Khách sẽ tự xuất hiện tại đây khi AI chốt đơn trong hội thoại."
          />
        ) : (
          <div className="rounded-xl border border-gray-100 dark:border-white/8">
            <table className="w-full">
              <thead className="border-b border-gray-100 bg-gray-50 dark:border-white/8 dark:bg-white/[0.03]">
                <tr>
                  {["Khách hàng", "Liên hệ", "Đơn hàng", "Chi tiêu", "Đơn cuối", "Phân loại"].map((h, i, arr) => (
                    <th key={h} className={`px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 ${i === 0 ? "rounded-tl-xl" : ""} ${i === arr.length - 1 ? "rounded-tr-xl" : ""}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-white/[0.06]">
                {customers.map((c) => (
                  <tr key={c.id} className="transition-colors hover:bg-gray-50 dark:hover:bg-white/[0.03]">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 text-sm font-bold text-white shadow-sm shadow-cyan-500/20">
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
                      <CustomerTagSelect customer={c} onChanged={handleTagChanged} />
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
