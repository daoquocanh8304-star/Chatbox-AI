"use client";

import { useShop } from "@/FRONTEND/context/ShopContext";

export default function ShopSelector() {
  const { shops, selectedShopId, selectShop, addShop, loading } = useShop();

  async function handleChange(value: string) {
    if (value === "__new__") {
      const name = window.prompt("Tên cửa hàng mới:");
      if (name?.trim()) {
        const err = await addShop(name.trim());
        if (err) window.alert(err);
      }
      return;
    }
    selectShop(value);
  }

  if (loading) {
    return <div className="h-9 w-48 rounded-lg bg-gray-100 dark:bg-gray-800 animate-pulse" />;
  }

  return (
    <div className="flex items-center gap-2">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l1-5h16l1 5" /><path d="M5 9v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" /><path d="M9 22V12h6v10" />
      </svg>
      <select
        value={selectedShopId ?? ""}
        onChange={(e) => handleChange(e.target.value)}
        className="text-sm border border-gray-200 dark:border-gray-700 dark:bg-gray-800 dark:text-white rounded-lg pl-2 pr-7 py-1.5 outline-none focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 cursor-pointer max-w-[220px]"
      >
        {shops.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
        <option value="__new__">+ Tạo cửa hàng mới…</option>
      </select>
    </div>
  );
}
