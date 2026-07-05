"use client";

import { useState, useEffect, useCallback } from "react";
import { useShop } from "@/FRONTEND/context/ShopContext";

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  original_price: number | null;
  stock: number;
  discount: string | null;
  warranty: string | null;
  created_at: string;
}

const CATEGORIES = ["Tất cả", "Laptop", "Laptop Gaming", "Điện thoại", "Phụ kiện"];
const FORM_CATEGORIES = ["Laptop", "Laptop Gaming", "Điện thoại", "Phụ kiện"];

function formatVND(amount: number) {
  return amount.toLocaleString("vi-VN") + "đ";
}

function categoryIcon(cat: string) {
  if (cat.toLowerCase().includes("laptop")) return "💻";
  if (cat.toLowerCase().includes("điện thoại")) return "📱";
  if (cat.toLowerCase().includes("tablet")) return "📟";
  if (cat.toLowerCase().includes("phụ kiện")) return "🎧";
  return "📦";
}

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
}

export default function SanPham() {
  const { selectedShopId } = useShop();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Tất cả");
  const [view, setView] = useState<"table" | "grid">("table");
  const [showModal, setShowModal] = useState(false);

  const loadProducts = useCallback(() => {
    if (!selectedShopId) return;
    const token = getToken();
    const params = new URLSearchParams({ shop: selectedShopId });
    if (search) params.set("search", search);
    if (category !== "Tất cả") params.set("category", category);

    setLoading(true);
    fetch(`/api/products?${params}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => r.json())
      .then(({ products: data }) => {
        setProducts(data ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [selectedShopId, search, category]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  return (
    <div className="h-full flex flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900 dark:text-white">Sản phẩm</h1>
          <p className="text-gray-500 dark:text-gray-400 text-xs mt-0.5">
            {loading ? "Đang tải..." : `${products.length} sản phẩm trong danh mục`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-700 rounded-lg px-3 py-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm sản phẩm, mã SKU..."
              className="bg-transparent text-xs outline-none text-gray-700 dark:text-gray-200 w-44 placeholder-gray-400 dark:placeholder-gray-500" />
          </div>
          <div className="flex items-center border border-gray-200 dark:border-gray-600 rounded-lg overflow-hidden">
            <button onClick={() => setView("table")} className={`px-2.5 py-2 ${view === "table" ? "bg-gray-100 dark:bg-gray-700" : "hover:bg-gray-50 dark:hover:bg-gray-700"} transition-colors`}>
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></svg>
            </button>
            <button onClick={() => setView("grid")} className={`px-2.5 py-2 ${view === "grid" ? "bg-gray-100 dark:bg-gray-700" : "hover:bg-gray-50 dark:hover:bg-gray-700"} transition-colors`}>
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></svg>
            </button>
          </div>
          <button onClick={() => setShowModal(true)}
            className="text-xs bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium">
            + Thêm sản phẩm
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-6 py-2.5 flex items-center gap-1.5">
        {CATEGORIES.map((cat) => (
          <button key={cat} onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${category === cat ? "bg-blue-600 text-white" : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"}`}>
            {cat}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="text-center py-16 text-gray-400">Đang tải dữ liệu...</div>
        ) : products.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-3xl mb-2">📦</p>
            <p className="text-sm">Cửa hàng này chưa có sản phẩm nào.</p>
            <button onClick={() => setShowModal(true)}
              className="mt-3 text-xs bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium">
              + Thêm sản phẩm đầu tiên
            </button>
          </div>
        ) : view === "table" ? (
          <table className="w-full bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden shadow-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700">
              <tr>
                {["Sản phẩm", "Danh mục", "Giá bán", "Giá gốc", "Tồn kho", "Trạng thái"].map((h) => (
                  <th key={h} className="text-left text-[11px] font-semibold text-gray-500 dark:text-gray-400 px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center text-xl shrink-0">
                        {categoryIcon(p.category)}
                      </div>
                      <div>
                        <p className="text-xs font-medium text-gray-900 dark:text-white">{p.name}</p>
                        <p className="text-[10px] text-gray-400 dark:text-gray-500">SKU: {p.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-gray-300">{p.category}</td>
                  <td className="px-4 py-3.5 text-xs font-bold text-gray-900 dark:text-white">{formatVND(p.price)}</td>
                  <td className="px-4 py-3.5 text-xs text-gray-400 line-through">{p.original_price ? formatVND(p.original_price) : "—"}</td>
                  <td className="px-4 py-3.5">
                    <span className={`text-xs font-bold ${p.stock === 0 ? "text-red-600 dark:text-red-400" : p.stock <= 3 ? "text-orange-600 dark:text-orange-400" : "text-green-700 dark:text-green-400"}`}>
                      {p.stock === 0 ? "Hết hàng" : `${p.stock} cái`}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${p.stock > 0 ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400" : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400"}`}>
                      {p.stock > 0 ? "Đang bán" : "Hết hàng"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="grid grid-cols-4 gap-4">
            {products.map((p) => (
              <div key={p.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden hover:border-blue-200 dark:hover:border-blue-700 transition-colors">
                <div className="h-28 bg-gray-50 dark:bg-gray-700 flex items-center justify-center text-5xl border-b border-gray-100 dark:border-gray-700">
                  {categoryIcon(p.category)}
                </div>
                <div className="p-3">
                  <p className="text-xs font-semibold text-gray-900 dark:text-white mb-0.5 truncate">{p.name}</p>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 mb-2">{p.category}</p>
                  <p className="text-sm font-bold text-blue-700 dark:text-blue-400 mb-1">{formatVND(p.price)}</p>
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-medium ${p.stock === 0 ? "text-red-600 dark:text-red-400" : "text-green-700 dark:text-green-400"}`}>
                      {p.stock === 0 ? "Hết hàng" : `Còn ${p.stock}`}
                    </span>
                    {p.discount && (
                      <span className="text-[10px] bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400 px-1.5 py-0.5 rounded-full font-semibold">
                        -{p.discount}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && selectedShopId && (
        <AddProductModal
          shopId={selectedShopId}
          onClose={() => setShowModal(false)}
          onCreated={() => { setShowModal(false); loadProducts(); }}
        />
      )}
    </div>
  );
}

function AddProductModal({ shopId, onClose, onCreated }: {
  shopId: string; onClose: () => void; onCreated: () => void;
}) {
  const [form, setForm] = useState({
    id: "", name: "", category: FORM_CATEGORIES[0],
    price: "", original_price: "", stock: "", discount: "", warranty: "", description: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function set(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit() {
    setError("");
    if (!form.id.trim() || !form.name.trim() || !form.price) {
      setError("Vui lòng nhập Mã SKU, Tên và Giá bán.");
      return;
    }
    setSaving(true);
    const token = getToken();
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({
        shopId,
        id: form.id.trim(),
        name: form.name.trim(),
        category: form.category,
        price: Number(form.price),
        original_price: form.original_price ? Number(form.original_price) : null,
        stock: form.stock ? Number(form.stock) : 0,
        discount: form.discount.trim() || null,
        warranty: form.warranty.trim() || null,
        description: form.description.trim() || null,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const { error: msg } = await res.json().catch(() => ({ error: "Lỗi" }));
      setError(msg === "duplicate key value violates unique constraint \"products_pkey\"" ? "Mã SKU đã tồn tại." : (msg ?? "Không thêm được sản phẩm."));
      return;
    }
    onCreated();
  }

  const inputCls = "w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-xs bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 placeholder-gray-400";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <h3 className="font-bold text-gray-900 dark:text-white">Thêm sản phẩm</h3>
          <p className="text-[11px] text-gray-400 mt-0.5">Sản phẩm sẽ được thêm vào cửa hàng đang chọn — AI tư vấn sẽ dùng dữ liệu này.</p>
        </div>
        <div className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-gray-600 dark:text-gray-300">Mã SKU *</label>
              <input className={inputCls} value={form.id} onChange={(e) => set("id", e.target.value)} placeholder="VD: LP010" />
            </div>
            <div>
              <label className="text-[11px] font-medium text-gray-600 dark:text-gray-300">Danh mục</label>
              <select className={inputCls} value={form.category} onChange={(e) => set("category", e.target.value)}>
                {FORM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-[11px] font-medium text-gray-600 dark:text-gray-300">Tên sản phẩm *</label>
            <input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="VD: Laptop Dell XPS 13" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-gray-600 dark:text-gray-300">Giá bán (đ) *</label>
              <input type="number" className={inputCls} value={form.price} onChange={(e) => set("price", e.target.value)} placeholder="12990000" />
            </div>
            <div>
              <label className="text-[11px] font-medium text-gray-600 dark:text-gray-300">Giá gốc (đ)</label>
              <input type="number" className={inputCls} value={form.original_price} onChange={(e) => set("original_price", e.target.value)} placeholder="15990000" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-medium text-gray-600 dark:text-gray-300">Tồn kho</label>
              <input type="number" className={inputCls} value={form.stock} onChange={(e) => set("stock", e.target.value)} placeholder="10" />
            </div>
            <div>
              <label className="text-[11px] font-medium text-gray-600 dark:text-gray-300">Giảm giá</label>
              <input className={inputCls} value={form.discount} onChange={(e) => set("discount", e.target.value)} placeholder="19%" />
            </div>
            <div>
              <label className="text-[11px] font-medium text-gray-600 dark:text-gray-300">Bảo hành</label>
              <input className={inputCls} value={form.warranty} onChange={(e) => set("warranty", e.target.value)} placeholder="12 tháng" />
            </div>
          </div>
          <div>
            <label className="text-[11px] font-medium text-gray-600 dark:text-gray-300">Mô tả</label>
            <textarea rows={2} className={`${inputCls} resize-none`} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Mô tả ngắn để AI tư vấn..." />
          </div>
          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
        </div>
        <div className="px-5 py-4 border-t border-gray-100 dark:border-gray-700 flex justify-end gap-2">
          <button onClick={onClose} className="text-xs px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">Huỷ</button>
          <button onClick={submit} disabled={saving} className="text-xs px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-60">
            {saving ? "Đang lưu..." : "Thêm sản phẩm"}
          </button>
        </div>
      </div>
    </div>
  );
}
