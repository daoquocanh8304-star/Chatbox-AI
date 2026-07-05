"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";

export interface Shop {
  id: string;
  name: string;
  created_at?: string;
}

interface ShopContextValue {
  shops: Shop[];
  selectedShopId: string | null;
  selectShop: (id: string) => void;
  addShop: (name: string) => Promise<string | null>; // trả lỗi (string) hoặc null nếu OK
  renameShop: (id: string, name: string) => Promise<string | null>;
  deleteShop: (id: string) => Promise<string | null>;
  loading: boolean;
}

const ShopContext = createContext<ShopContextValue | null>(null);

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
}

function authHeaders(json = false): Record<string, string> {
  const token = getToken();
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [shops, setShops] = useState<Shop[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const res = await fetch("/api/shops", { headers: authHeaders() });
    if (res.ok) {
      const data = await res.json();
      const list: Shop[] = data.shops ?? [];
      setShops(list);
      const saved = typeof window !== "undefined" ? localStorage.getItem("selected_shop_id") : null;
      const valid = list.find((s) => s.id === saved);
      setSelectedShopId(valid ? saved : list[0]?.id ?? null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function selectShop(id: string) {
    setSelectedShopId(id);
    if (typeof window !== "undefined") localStorage.setItem("selected_shop_id", id);
  }

  async function addShop(name: string): Promise<string | null> {
    const res = await fetch("/api/shops", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify({ name }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return data.error ?? "Tạo cửa hàng thất bại";
    setShops((prev) => [...prev, data.shop]);
    selectShop(data.shop.id);
    return null;
  }

  async function renameShop(id: string, name: string): Promise<string | null> {
    const res = await fetch(`/api/shops/${id}`, {
      method: "PATCH",
      headers: authHeaders(true),
      body: JSON.stringify({ name }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return data.error ?? "Đổi tên thất bại";
    setShops((prev) => prev.map((s) => (s.id === id ? data.shop : s)));
    return null;
  }

  async function deleteShop(id: string): Promise<string | null> {
    const res = await fetch(`/api/shops/${id}`, { method: "DELETE", headers: authHeaders() });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return data.error ?? "Xoá thất bại";
    const next = shops.filter((s) => s.id !== id);
    setShops(next);
    if (selectedShopId === id) {
      const nextId = next[0]?.id ?? null;
      setSelectedShopId(nextId);
      if (nextId && typeof window !== "undefined") localStorage.setItem("selected_shop_id", nextId);
    }
    return null;
  }

  return (
    <ShopContext.Provider
      value={{ shops, selectedShopId, selectShop, addShop, renameShop, deleteShop, loading }}
    >
      {children}
    </ShopContext.Provider>
  );
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop phải dùng bên trong <ShopProvider>");
  return ctx;
}
