"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "motion/react";
import { useShop } from "@/FRONTEND/context/ShopContext";
import { Badge, EmptyState, Ic } from "@/FRONTEND/components/ui/kit";

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  original_price: number | null;
  stock: number;
  discount: string | null;
  warranty: string | null;
  description?: string | null;
  created_at: string;
}

const CATEGORIES = ["Tất cả", "Laptop", "Laptop Gaming", "Điện thoại", "Phụ kiện"];
const FORM_CATEGORIES = ["Laptop", "Laptop Gaming", "Điện thoại", "Phụ kiện"];

const IC = {
  search: (<><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>),
  rows: (<><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></>),
  grid: (<><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></>),
  plus: (<><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></>),
  pencil: (<><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" /></>),
  trash: (<><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>),
  box: (<><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" /></>),
  close: (<><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>),
};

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
  const [modal, setModal] = useState<{ mode: "add" } | { mode: "edit"; product: Product } | null>(null);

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

  async function removeProduct(p: Product) {
    if (!window.confirm(`Xoá sản phẩm "${p.name}" (SKU ${p.id})?\nAI sẽ ngừng tư vấn sản phẩm này. Đơn hàng cũ không bị ảnh hưởng. Không thể hoàn tác.`)) return;
    const token = getToken();
    const res = await fetch(`/api/products/${p.id}`, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }).catch(() => null);
    if (res?.ok) {
      setProducts((prev) => prev.filter((x) => x.id !== p.id));
    } else {
      const data = await res?.json().catch(() => ({}));
      window.alert(data?.error ?? "Không xoá được sản phẩm.");
    }
  }

  const actionBtn = "grid h-7 w-7 place-items-center rounded-lg text-gray-400 transition-colors";

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-white/[0.02] dark:shadow-none">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-6 py-4 dark:border-white/8">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-gray-900 dark:text-white">Sản phẩm</h1>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            {loading ? "Đang tải..." : `${products.length} sản phẩm · AI tư vấn dựa trên dữ liệu này`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 transition focus-within:border-cyan-400/40 focus-within:ring-2 focus-within:ring-cyan-400/20 dark:border-white/10 dark:bg-white/[0.03]">
            <Ic d={IC.search} size={14} className="text-gray-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm sản phẩm, mã SKU..."
              className="w-44 bg-transparent text-xs text-gray-700 outline-none placeholder-gray-400 dark:text-gray-200 dark:placeholder-gray-500" />
          </div>
          <div className="flex items-center overflow-hidden rounded-xl border border-gray-200 dark:border-white/10">
            {(["table", "grid"] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} title={v === "table" ? "Dạng bảng" : "Dạng lưới"}
                className={`px-2.5 py-2 transition-colors ${view === v ? "bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-white" : "text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5"}`}>
                <Ic d={v === "table" ? IC.rows : IC.grid} size={14} />
              </button>
            ))}
          </div>
          <button onClick={() => setModal({ mode: "add" })}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110 active:scale-[0.98]">
            <Ic d={IC.plus} size={13} />
            Thêm sản phẩm
          </button>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-gray-100 px-6 py-2.5 no-scrollbar dark:border-white/8">
        {CATEGORIES.map((cat) => (
          <button key={cat} onClick={() => setCategory(cat)}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
              category === cat
                ? "bg-gradient-to-r from-blue-500 to-cyan-400 text-white shadow-sm shadow-cyan-500/20"
                : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
            }`}>
            {cat}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3, 4].map((i) => <div key={i} className="shimmer-track h-14 rounded-xl bg-gray-100 dark:bg-white/[0.04]" />)}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={<Ic d={IC.box} size={26} />}
            title="Cửa hàng này chưa có sản phẩm nào"
            desc="Thêm sản phẩm để AI bắt đầu tư vấn và chốt đơn cho khách."
            action={
              <button onClick={() => setModal({ mode: "add" })}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110 active:scale-[0.98]">
                <Ic d={IC.plus} size={13} /> Thêm sản phẩm đầu tiên
              </button>
            }
          />
        ) : view === "table" ? (
          <div className="rounded-xl border border-gray-100 dark:border-white/8">
            <table className="w-full">
              <thead className="border-b border-gray-100 bg-gray-50 dark:border-white/8 dark:bg-white/[0.03]">
                <tr>
                  {["Sản phẩm", "Danh mục", "Giá bán", "Giá gốc", "Tồn kho", "Trạng thái", "Thao tác"].map((h, i, arr) => (
                    <th key={h} className={`px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 ${i === 0 ? "rounded-tl-xl" : ""} ${i === arr.length - 1 ? "rounded-tr-xl" : ""}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-white/[0.06]">
                {products.map((p) => (
                  <tr key={p.id} className="group transition-colors hover:bg-gray-50 dark:hover:bg-white/[0.03]">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gray-100 text-xl dark:bg-white/5">
                          {categoryIcon(p.category)}
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-900 dark:text-white">{p.name}</p>
                          <p className="font-mono text-[10px] text-gray-400 dark:text-gray-500">SKU: {p.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-gray-300">{p.category}</td>
                    <td className="px-4 py-3.5 text-xs font-bold text-gray-900 dark:text-white">{formatVND(p.price)}</td>
                    <td className="px-4 py-3.5 text-xs text-gray-400 line-through">{p.original_price ? formatVND(p.original_price) : "—"}</td>
                    <td className="px-4 py-3.5">
                      <span className={`text-xs font-bold ${p.stock === 0 ? "text-rose-600 dark:text-rose-400" : p.stock <= 3 ? "text-amber-600 dark:text-amber-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                        {p.stock === 0 ? "Hết hàng" : `${p.stock} cái`}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={p.stock > 0 ? "green" : "red"}>{p.stock > 0 ? "Đang bán" : "Hết hàng"}</Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1">
                        <button onClick={() => setModal({ mode: "edit", product: p })} title="Sửa sản phẩm"
                          className={`${actionBtn} hover:bg-cyan-50 hover:text-cyan-600 dark:hover:bg-cyan-400/10 dark:hover:text-cyan-300`}>
                          <Ic d={IC.pencil} size={14} />
                        </button>
                        <button onClick={() => removeProduct(p)} title="Xoá sản phẩm"
                          className={`${actionBtn} hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-400/10 dark:hover:text-rose-400`}>
                          <Ic d={IC.trash} size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((p) => (
              <div key={p.id} className="group overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-cyan-400/30 dark:border-white/8 dark:bg-white/[0.03] dark:shadow-none">
                <div className="relative flex h-28 items-center justify-center border-b border-gray-100 bg-gray-50 text-5xl dark:border-white/8 dark:bg-white/[0.02]">
                  {categoryIcon(p.category)}
                  <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <button onClick={() => setModal({ mode: "edit", product: p })} title="Sửa sản phẩm"
                      className="grid h-7 w-7 place-items-center rounded-lg bg-white/90 text-gray-500 shadow-sm backdrop-blur transition hover:text-cyan-600 dark:bg-gray-900/80 dark:text-gray-300 dark:hover:text-cyan-300">
                      <Ic d={IC.pencil} size={13} />
                    </button>
                    <button onClick={() => removeProduct(p)} title="Xoá sản phẩm"
                      className="grid h-7 w-7 place-items-center rounded-lg bg-white/90 text-gray-500 shadow-sm backdrop-blur transition hover:text-rose-500 dark:bg-gray-900/80 dark:text-gray-300 dark:hover:text-rose-400">
                      <Ic d={IC.trash} size={13} />
                    </button>
                  </div>
                </div>
                <div className="p-3">
                  <p className="mb-0.5 truncate text-xs font-semibold text-gray-900 dark:text-white">{p.name}</p>
                  <p className="mb-2 text-[10px] text-gray-400 dark:text-gray-500">{p.category}</p>
                  <p className="mb-1 text-sm font-bold text-brand-600 dark:text-cyan-300">{formatVND(p.price)}</p>
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-medium ${p.stock === 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                      {p.stock === 0 ? "Hết hàng" : `Còn ${p.stock}`}
                    </span>
                    {p.discount && <Badge tone="yellow">-{p.discount}</Badge>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modal && selectedShopId && (
        <ProductModal
          shopId={selectedShopId}
          initial={modal.mode === "edit" ? modal.product : null}
          onClose={() => setModal(null)}
          onSaved={(saved, isNew) => {
            setModal(null);
            if (isNew) {
              loadProducts();
            } else {
              setProducts((prev) => prev.map((x) => (x.id === saved.id ? { ...x, ...saved } : x)));
            }
          }}
        />
      )}
    </div>
  );
}

/* ---------- Modal Thêm / Sửa sản phẩm (dùng chung) ---------- */
function ProductModal({ shopId, initial, onClose, onSaved }: {
  shopId: string;
  initial: Product | null; // null = thêm mới; có giá trị = sửa
  onClose: () => void;
  onSaved: (product: Product, isNew: boolean) => void;
}) {
  const editing = !!initial;
  const [form, setForm] = useState({
    id: initial?.id ?? "",
    name: initial?.name ?? "",
    category: initial?.category ?? FORM_CATEGORIES[0],
    price: initial ? String(initial.price) : "",
    original_price: initial?.original_price ? String(initial.original_price) : "",
    stock: initial ? String(initial.stock) : "",
    discount: initial?.discount ?? "",
    warranty: initial?.warranty ?? "",
    description: initial?.description ?? "",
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
    const fields = {
      name: form.name.trim(),
      category: form.category,
      price: Number(form.price),
      original_price: form.original_price ? Number(form.original_price) : null,
      stock: form.stock ? Number(form.stock) : 0,
      discount: form.discount.trim() || null,
      warranty: form.warranty.trim() || null,
      description: form.description.trim() || null,
    };
    const res = await fetch(editing ? `/api/products/${initial!.id}` : "/api/products", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(editing ? fields : { shopId, id: form.id.trim(), ...fields }),
    }).catch(() => null);
    setSaving(false);
    if (!res?.ok) {
      const { error: msg } = (await res?.json().catch(() => ({}))) ?? {};
      setError(
        msg === 'duplicate key value violates unique constraint "products_pkey"'
          ? "Mã SKU đã tồn tại."
          : (msg ?? (editing ? "Không lưu được thay đổi." : "Không thêm được sản phẩm."))
      );
      return;
    }
    const data = await res.json().catch(() => ({}));
    onSaved(data.product ?? { ...(initial ?? {}), ...fields, id: form.id.trim() } as Product, !editing);
  }

  const inputCls =
    "w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800 outline-none transition placeholder-gray-400 focus:border-cyan-400/40 focus:ring-2 focus:ring-cyan-400/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-200 dark:placeholder-gray-500 disabled:opacity-60";
  const labelCls = "mb-1 block text-[11px] font-medium text-gray-600 dark:text-gray-300";

  return (
    <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-gray-900 dark:shadow-black/60"
      >
        <div className="flex items-start justify-between border-b border-gray-100 px-5 py-4 dark:border-white/8">
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white">{editing ? "Sửa sản phẩm" : "Thêm sản phẩm"}</h3>
            <p className="mt-0.5 text-[11px] text-gray-400 dark:text-gray-500">
              {editing ? "AI sẽ dùng thông tin mới ngay sau khi lưu." : "Sản phẩm thuộc cửa hàng đang chọn — AI tư vấn sẽ dùng dữ liệu này."}
            </p>
          </div>
          <button onClick={onClose} aria-label="Đóng" className="grid h-8 w-8 place-items-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/5 dark:hover:text-white">
            <Ic d={IC.close} size={15} />
          </button>
        </div>
        <div className="space-y-3 p-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Mã SKU *</label>
              <input className={inputCls} value={form.id} onChange={(e) => set("id", e.target.value)} placeholder="VD: LP010"
                disabled={editing} title={editing ? "Mã SKU là khoá định danh, không đổi được" : undefined} />
            </div>
            <div>
              <label className={labelCls}>Danh mục</label>
              <select className={inputCls} value={form.category} onChange={(e) => set("category", e.target.value)}>
                {FORM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Tên sản phẩm *</label>
            <input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="VD: Laptop Dell XPS 13" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Giá bán (đ) *</label>
              <input type="number" className={inputCls} value={form.price} onChange={(e) => set("price", e.target.value)} placeholder="12990000" />
            </div>
            <div>
              <label className={labelCls}>Giá gốc (đ)</label>
              <input type="number" className={inputCls} value={form.original_price} onChange={(e) => set("original_price", e.target.value)} placeholder="15990000" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Tồn kho</label>
              <input type="number" className={inputCls} value={form.stock} onChange={(e) => set("stock", e.target.value)} placeholder="10" />
            </div>
            <div>
              <label className={labelCls}>Giảm giá</label>
              <input className={inputCls} value={form.discount} onChange={(e) => set("discount", e.target.value)} placeholder="19%" />
            </div>
            <div>
              <label className={labelCls}>Bảo hành</label>
              <input className={inputCls} value={form.warranty} onChange={(e) => set("warranty", e.target.value)} placeholder="12 tháng" />
            </div>
          </div>
          <div>
            <label className={labelCls}>Mô tả</label>
            <textarea rows={2} className={`${inputCls} resize-none`} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Mô tả ngắn để AI tư vấn..." />
          </div>
          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4 dark:border-white/8">
          <button onClick={onClose} className="rounded-full border border-gray-200 px-4 py-2 text-xs font-medium text-gray-600 transition hover:border-gray-300 dark:border-white/15 dark:text-gray-300 dark:hover:border-white/30 dark:hover:text-white">
            Huỷ
          </button>
          <button onClick={submit} disabled={saving}
            className="rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60">
            {saving ? "Đang lưu..." : editing ? "Lưu thay đổi" : "Thêm sản phẩm"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
