"use client";

import { useState, useEffect, useCallback } from "react";
import { useShop } from "@/FRONTEND/context/ShopContext";

interface Promotion { code: string; description: string; min_order: number; expiry: string }
interface Faq { question: string; answer: string }

interface Settings {
  store_name: string;
  description: string;
  hotline: string;
  email: string;
  address: string;
  working_hours: string;
  policy_return: string;
  policy_warranty: string;
  policy_shipping: string;
  policy_payment: string;
  policy_installment: string;
  promotions: Promotion[];
  faq: Faq[];
}

const EMPTY: Settings = {
  store_name: "", description: "", hotline: "", email: "", address: "", working_hours: "",
  policy_return: "", policy_warranty: "", policy_shipping: "", policy_payment: "", policy_installment: "",
  promotions: [], faq: [],
};

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
}

export default function CaiDatCuaHang() {
  const { selectedShopId } = useShop();
  const [form, setForm] = useState<Settings>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    if (!selectedShopId) return;
    setLoading(true);
    const token = getToken();
    const res = await fetch(`/api/shop-settings?shop=${selectedShopId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.ok) {
      const { settings } = await res.json();
      setForm({
        ...EMPTY,
        ...settings,
        promotions: settings.promotions ?? [],
        faq: settings.faq ?? [],
      });
    }
    setLoading(false);
  }, [selectedShopId]);

  useEffect(() => { load(); }, [load]);

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function save() {
    if (!selectedShopId) return;
    setSaving(true);
    const token = getToken();
    await fetch("/api/shop-settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ shopId: selectedShopId, ...form }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  const inputCls = "w-full border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 placeholder-gray-400 dark:placeholder-gray-500";
  const labelCls = "text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block";
  const cardCls = "bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm p-5";

  return (
    <div className="h-full overflow-y-auto bg-gray-50 dark:bg-gray-900 p-6">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white">Cài đặt cửa hàng</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
          Đây là nguồn kiến thức AI dùng để tư vấn — chỉnh ở đây, AI cập nhật ngay.
        </p>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Đang tải...</div>
      ) : (
        <div className="max-w-3xl space-y-5 pb-20">
          {/* Thông tin cơ bản */}
          <div className={cardCls}>
            <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Thông tin cơ bản</h2>
            <div className="space-y-4">
              <div>
                <label className={labelCls}>Tên cửa hàng *</label>
                <input className={inputCls} value={form.store_name} onChange={(e) => set("store_name", e.target.value)} placeholder="VD: TechShop Vietnam" />
              </div>
              <div>
                <label className={labelCls}>Mô tả cửa hàng</label>
                <textarea rows={2} className={inputCls + " resize-none"} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Cửa hàng bán gì, đặc điểm nổi bật..." />
              </div>
              <div>
                <label className={labelCls}>Địa chỉ</label>
                <input className={inputCls} value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="123 Nguyễn Huệ, Quận 1, TP.HCM" />
              </div>
            </div>
          </div>

          {/* Liên hệ */}
          <div className={cardCls}>
            <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Liên hệ & giờ làm việc</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Hotline</label>
                <input className={inputCls} value={form.hotline} onChange={(e) => set("hotline", e.target.value)} placeholder="1800-9999" />
              </div>
              <div>
                <label className={labelCls}>Email hỗ trợ</label>
                <input className={inputCls} value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="support@cuahang.vn" />
              </div>
              <div className="col-span-2">
                <label className={labelCls}>Giờ làm việc</label>
                <input className={inputCls} value={form.working_hours} onChange={(e) => set("working_hours", e.target.value)} placeholder="8:00 - 21:00, Thứ 2 - Chủ nhật" />
              </div>
            </div>
          </div>

          {/* Chính sách */}
          <div className={cardCls}>
            <h2 className="font-semibold text-gray-900 dark:text-white mb-1">Chính sách</h2>
            <p className="text-[11px] text-gray-400 mb-4">Để trống phần nào thì AI sẽ không nhắc tới phần đó.</p>
            <div className="space-y-4">
              {([
                ["policy_return", "Đổi trả"],
                ["policy_warranty", "Bảo hành"],
                ["policy_shipping", "Vận chuyển"],
                ["policy_payment", "Thanh toán"],
                ["policy_installment", "Trả góp"],
              ] as const).map(([key, label]) => (
                <div key={key}>
                  <label className={labelCls}>{label}</label>
                  <textarea rows={2} className={inputCls + " resize-none"} value={form[key]} onChange={(e) => set(key, e.target.value)} placeholder={`Mô tả chính sách ${label.toLowerCase()}...`} />
                </div>
              ))}
            </div>
          </div>

          {/* Khuyến mãi */}
          <div className={cardCls}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900 dark:text-white">Khuyến mãi</h2>
              <button onClick={() => set("promotions", [...form.promotions, { code: "", description: "", min_order: 0, expiry: "" }])}
                className="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-3 py-1.5 rounded-lg font-medium hover:bg-blue-100 dark:hover:bg-blue-900/50">
                + Thêm mã
              </button>
            </div>
            {form.promotions.length === 0 ? (
              <p className="text-xs text-gray-400">Chưa có khuyến mãi nào.</p>
            ) : (
              <div className="space-y-3">
                {form.promotions.map((promo, i) => (
                  <div key={i} className="border border-gray-100 dark:border-gray-700 rounded-lg p-3 space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      <input className={inputCls} value={promo.code} placeholder="Mã (VD: SALE10)"
                        onChange={(e) => { const u = [...form.promotions]; u[i] = { ...promo, code: e.target.value }; set("promotions", u); }} />
                      <input type="number" className={inputCls} value={promo.min_order || ""} placeholder="Đơn tối thiểu (đ)"
                        onChange={(e) => { const u = [...form.promotions]; u[i] = { ...promo, min_order: Number(e.target.value) }; set("promotions", u); }} />
                      <input className={inputCls} value={promo.expiry} placeholder="HSD (31/12/2026)"
                        onChange={(e) => { const u = [...form.promotions]; u[i] = { ...promo, expiry: e.target.value }; set("promotions", u); }} />
                    </div>
                    <div className="flex gap-2">
                      <input className={inputCls} value={promo.description} placeholder="Mô tả khuyến mãi"
                        onChange={(e) => { const u = [...form.promotions]; u[i] = { ...promo, description: e.target.value }; set("promotions", u); }} />
                      <button onClick={() => set("promotions", form.promotions.filter((_, j) => j !== i))}
                        className="text-xs text-red-500 px-3 rounded-lg border border-red-100 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/20 shrink-0">Xoá</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* FAQ */}
          <div className={cardCls}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900 dark:text-white">Câu hỏi thường gặp (FAQ)</h2>
              <button onClick={() => set("faq", [...form.faq, { question: "", answer: "" }])}
                className="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-3 py-1.5 rounded-lg font-medium hover:bg-blue-100 dark:hover:bg-blue-900/50">
                + Thêm câu hỏi
              </button>
            </div>
            {form.faq.length === 0 ? (
              <p className="text-xs text-gray-400">Chưa có câu hỏi nào.</p>
            ) : (
              <div className="space-y-3">
                {form.faq.map((item, i) => (
                  <div key={i} className="border border-gray-100 dark:border-gray-700 rounded-lg p-3 space-y-2">
                    <div className="flex gap-2">
                      <input className={inputCls} value={item.question} placeholder="Câu hỏi"
                        onChange={(e) => { const u = [...form.faq]; u[i] = { ...item, question: e.target.value }; set("faq", u); }} />
                      <button onClick={() => set("faq", form.faq.filter((_, j) => j !== i))}
                        className="text-xs text-red-500 px-3 rounded-lg border border-red-100 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/20 shrink-0">Xoá</button>
                    </div>
                    <textarea rows={2} className={inputCls + " resize-none"} value={item.answer} placeholder="Câu trả lời"
                      onChange={(e) => { const u = [...form.faq]; u[i] = { ...item, answer: e.target.value }; set("faq", u); }} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Save bar */}
      <div className="fixed bottom-0 left-0 lg:left-[290px] right-0 bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700 px-6 py-3 flex items-center justify-between z-10">
        <p className="text-xs text-gray-500 dark:text-gray-400">Thay đổi áp dụng ngay cho AI sau khi lưu</p>
        <button onClick={save} disabled={saving || loading}
          className={`px-6 py-2 rounded-xl text-sm font-medium transition-all disabled:opacity-60 ${saved ? "bg-green-600 text-white" : "bg-blue-600 text-white hover:bg-blue-700"}`}>
          {saving ? "Đang lưu..." : saved ? "✓ Đã lưu!" : "Lưu cài đặt"}
        </button>
      </div>
      <div className="h-16" />
    </div>
  );
}
