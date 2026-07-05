"use client";

import { useState } from "react";
import { useShop } from "@/FRONTEND/context/ShopContext";

function formatDate(iso?: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function QuanLyCuaHang() {
  const { shops, selectedShopId, selectShop, addShop, renameShop, deleteShop, loading } = useShop();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate() {
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    const err = await addShop(name.trim());
    setBusy(false);
    if (err) { setError(err); return; }
    setName("");
    setShowCreate(false);
  }

  async function handleRename(id: string, current: string) {
    const newName = window.prompt("Đổi tên cửa hàng:", current);
    if (newName?.trim() && newName.trim() !== current) {
      const err = await renameShop(id, newName.trim());
      if (err) window.alert(err);
    }
  }

  async function handleDelete(id: string, shopName: string) {
    if (!window.confirm(`Xoá cửa hàng "${shopName}"? Toàn bộ key, cấu hình AI và hội thoại của cửa hàng này sẽ bị xoá. Không thể hoàn tác.`)) return;
    const err = await deleteShop(id);
    if (err) window.alert(err);
  }

  return (
    <div className="h-full overflow-y-auto bg-gray-50 dark:bg-gray-900 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Quản lý cửa hàng</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
            Mỗi cửa hàng là một chatbot riêng: mã nhúng, cấu hình AI và hội thoại riêng.
          </p>
        </div>
        <button
          onClick={() => { setShowCreate(true); setName(""); setError(null); }}
          className="flex items-center gap-2 bg-blue-600 text-white text-sm px-4 py-2 rounded-xl font-medium hover:bg-blue-700 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          Tạo cửa hàng
        </button>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400 text-sm">Đang tải...</div>
      ) : shops.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-500">
          <p className="text-4xl mb-3">🏪</p>
          <p className="text-sm">Chưa có cửa hàng nào. Bấm &quot;Tạo cửa hàng&quot; để bắt đầu.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {shops.map((s) => {
            const active = s.id === selectedShopId;
            return (
              <div
                key={s.id}
                className={`bg-white dark:bg-gray-800 rounded-2xl border p-5 shadow-sm transition-all ${active ? "border-blue-500 ring-2 ring-blue-100 dark:ring-blue-900/40" : "border-gray-100 dark:border-gray-700"}`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l1-5h16l1 5" /><path d="M5 9v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" /><path d="M9 22V12h6v10" /></svg>
                  </div>
                  {active && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400">
                      Đang dùng
                    </span>
                  )}
                </div>

                <h3 className="font-semibold text-gray-900 dark:text-white mb-1 line-clamp-2">{s.name}</h3>
                <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">Tạo ngày: {formatDate(s.created_at)}</p>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => selectShop(s.id)}
                    disabled={active}
                    className={`flex-1 text-sm py-2 rounded-lg font-medium transition-colors ${active ? "bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-default" : "bg-blue-600 text-white hover:bg-blue-700"}`}
                  >
                    {active ? "✓ Đang chọn" : "Chọn cửa hàng"}
                  </button>
                  <button
                    onClick={() => handleRename(s.id, s.name)}
                    title="Đổi tên"
                    className="w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:text-blue-600 hover:border-blue-300 transition-colors"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                  </button>
                  <button
                    onClick={() => handleDelete(s.id, s.name)}
                    title="Xoá"
                    className="w-9 h-9 flex items-center justify-center rounded-lg border border-red-200 dark:border-red-800 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h2 className="font-bold text-gray-900 dark:text-white text-lg mb-4">Tạo cửa hàng mới</h2>
            <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Tên cửa hàng</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              placeholder="VD: Shop điện tử, Cửa hàng thời trang…"
              className="w-full border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 mb-3"
              autoFocus
            />
            {error && <p className="text-xs text-red-600 dark:text-red-400 mb-3">{error}</p>}
            <div className="flex gap-2">
              <button onClick={() => setShowCreate(false)} className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700">Huỷ</button>
              <button onClick={handleCreate} disabled={busy || !name.trim()} className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                {busy ? "Đang tạo..." : "Tạo cửa hàng"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
