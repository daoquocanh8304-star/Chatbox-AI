"use client";

import { useState, useEffect } from "react";
import { useShop } from "@/FRONTEND/context/ShopContext";

interface Customer { tag: string | null }

const TAG_META: Record<string, { color: string; desc: string }> = {
  VIP: { color: "#7c3aed", desc: "Khách hàng chi tiêu nhiều" },
  "Thường xuyên": { color: "#2563eb", desc: "Mua từ 3 lần trở lên" },
  Mới: { color: "#16a34a", desc: "Khách hàng mới" },
  "Tiềm năng": { color: "#d97706", desc: "Đã chat nhưng chưa mua" },
  "Cần chăm sóc": { color: "#dc2626", desc: "Khách hàng có vấn đề" },
};
const FALLBACK_COLORS = ["#0891b2", "#be185d", "#65a30d", "#7c3aed", "#2563eb"];

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
}

export default function QuanLyTags() {
  const { selectedShopId } = useShop();
  const [tags, setTags] = useState<{ name: string; count: number; color: string; desc: string }[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!selectedShopId) return;
    setLoading(true);
    const token = getToken();
    fetch(`/api/customers?shop=${selectedShopId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => (r.ok ? r.json() : { customers: [] }))
      .then(({ customers }: { customers: Customer[] }) => {
        const list = customers ?? [];
        setTotal(list.length);
        const counts = new Map<string, number>();
        for (const c of list) {
          const t = c.tag?.trim() || "Chưa phân loại";
          counts.set(t, (counts.get(t) ?? 0) + 1);
        }
        let fi = 0;
        const rows = Array.from(counts.entries())
          .sort((a, b) => b[1] - a[1])
          .map(([name, count]) => ({
            name,
            count,
            color: TAG_META[name]?.color ?? FALLBACK_COLORS[fi++ % FALLBACK_COLORS.length],
            desc: TAG_META[name]?.desc ?? "Nhãn tuỳ chỉnh",
          }));
        setTags(rows);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [selectedShopId]);

  return (
    <div className="h-full overflow-y-auto bg-gray-50 dark:bg-gray-900 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Quản lý Tags</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
            Phân loại khách hàng theo nhãn — số liệu thật của cửa hàng đang chọn
          </p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Đang tải...</div>
      ) : total === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-3xl mb-2">🏷️</p>
          <p className="text-sm">Cửa hàng này chưa có khách hàng nào để phân loại.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 max-w-3xl">
            {tags.map((tag) => {
              const pct = Math.round((tag.count / total) * 100);
              return (
                <div key={tag.name} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white flex-shrink-0" style={{ backgroundColor: tag.color }}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-semibold text-gray-900 dark:text-white text-sm">{tag.name}</span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: tag.color }}>
                          {tag.count} khách
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{tag.desc}</p>
                    </div>
                    <span className="text-sm font-bold text-gray-900 dark:text-white flex-shrink-0">{pct}%</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden mt-3">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: tag.color }} />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-gray-400 mt-5 max-w-3xl">
            Nhãn được lấy từ trường phân loại của khách hàng. Đổi nhãn cho từng khách ở trang{" "}
            <span className="text-blue-600 dark:text-blue-400">Khách hàng</span>.
          </p>
        </>
      )}
    </div>
  );
}
