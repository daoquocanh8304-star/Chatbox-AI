"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

interface Shop {
  id: string;
  name: string;
  created_at?: string;
}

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
function formatDate(iso?: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "long", year: "numeric" });
}

export default function ChonCuaHang() {
  const router = useRouter();
  const [shops, setShops] = useState<Shop[]>([]);
  const [userName, setUserName] = useState("");
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const init = useCallback(async () => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    const me = await fetch("/api/auth/me", { headers: authHeaders() }).then((r) => r.json()).catch(() => null);
    if (!me?.user) {
      router.replace("/login");
      return;
    }
    setUserName(me.user.name ?? "");

    const res = await fetch("/api/shops", { headers: authHeaders() });
    if (res.ok) {
      const data = await res.json();
      setShops(data.shops ?? []);
    }
    setLoading(false);
  }, [router]);

  useEffect(() => {
    init();
  }, [init]);

  function chooseShop(id: string) {
    localStorage.setItem("selected_shop_id", id);
    router.push("/dashboard");
  }

  async function createShop() {
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/shops", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify({ name: name.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Tạo cửa hàng thất bại");
      return;
    }
    setShops((p) => [...p, data.shop]);
    setName("");
    setShowCreate(false);
  }

  async function removeShop(id: string, shopName: string) {
    if (
      !window.confirm(
        `Xoá cửa hàng "${shopName}"?\nToàn bộ dữ liệu của cửa hàng (sản phẩm, hội thoại, khách hàng, đơn hàng, key, cấu hình AI) sẽ bị xoá vĩnh viễn. Không thể hoàn tác.`
      )
    )
      return;
    const res = await fetch(`/api/shops/${id}`, { method: "DELETE", headers: authHeaders() });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      window.alert(data.error ?? "Xoá thất bại");
      return;
    }
    setShops((p) => p.filter((s) => s.id !== id));
    // Nếu đang chọn đúng shop vừa xoá thì bỏ chọn để tránh dashboard trỏ vào shop không tồn tại
    if (localStorage.getItem("selected_shop_id") === id) {
      localStorage.removeItem("selected_shop_id");
    }
  }

  function logout() {
    localStorage.removeItem("auth_token");
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      {/* Header */}
      <header className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white rounded-full px-4 py-2 shadow-sm">
            <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
            </div>
            <span className="font-bold text-gray-900">ChatAI</span>
          </div>
          <div className="bg-white rounded-full px-4 py-2 shadow-sm flex items-center gap-2 text-sm text-gray-700">
            Quản lý cửa hàng
            <span className="bg-blue-600 text-white text-xs font-semibold w-5 h-5 rounded-full flex items-center justify-center">{shops.length}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => { setShowCreate(true); setName(""); setError(null); }}
            className="flex items-center gap-2 bg-blue-600 text-white text-sm px-4 py-2.5 rounded-full font-medium hover:bg-blue-700 transition-colors shadow-sm"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            Tạo cửa hàng
          </button>
          {userName && <span className="text-sm text-gray-500 hidden sm:inline">{userName}</span>}
          <button onClick={logout} title="Đăng xuất" className="w-10 h-10 flex items-center justify-center bg-white rounded-full shadow-sm text-gray-500 hover:text-red-600 transition-colors">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
          </button>
        </div>
      </header>

      {/* Body */}
      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="text-center mb-10">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Chọn cửa hàng để vào quản lý</h1>
          <p className="text-gray-500 text-sm">Mỗi cửa hàng là một chatbot riêng với cấu hình và hội thoại riêng.</p>
        </div>

        {loading ? (
          <div className="text-center py-16 text-gray-400 text-sm">Đang tải...</div>
        ) : shops.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">🏪</p>
            <p className="text-sm">Chưa có cửa hàng nào. Bấm &quot;Tạo cửa hàng&quot; để bắt đầu.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {shops.map((s) => (
              <div key={s.id} className="relative bg-white rounded-2xl shadow-md border border-gray-100 p-6 flex flex-col items-center text-center hover:shadow-lg transition-shadow group">
                {/* Nút xoá — chỉ hiện khi còn từ 2 cửa hàng trở lên (server cũng chặn xoá cửa hàng cuối) */}
                {shops.length > 1 && (
                  <button
                    onClick={() => removeShop(s.id, s.name)}
                    title="Xoá cửa hàng"
                    className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-lg text-gray-300 hover:text-red-600 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                  </button>
                )}
                <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mb-4">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l1-5h16l1 5" /><path d="M5 9v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" /><path d="M9 22V12h6v10" /></svg>
                </div>
                <h3 className="font-bold text-gray-900 mb-1">{s.name}</h3>
                <p className="text-xs text-orange-500 font-medium mb-5">Tạo ngày: {formatDate(s.created_at)}</p>
                <button
                  onClick={() => chooseShop(s.id)}
                  className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3 rounded-xl font-semibold text-sm hover:from-blue-600 hover:to-blue-700 transition-all shadow-sm"
                >
                  Chọn cửa hàng
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Create modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h2 className="font-bold text-gray-900 text-lg mb-4">Tạo cửa hàng mới</h2>
            <label className="text-xs font-medium text-gray-700 mb-1 block">Tên cửa hàng</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createShop()}
              placeholder="VD: Shop điện tử, Cửa hàng thời trang…"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 mb-3"
              autoFocus
            />
            {error && <p className="text-xs text-red-600 mb-3">{error}</p>}
            <div className="flex gap-2">
              <button onClick={() => setShowCreate(false)} className="flex-1 border border-gray-200 text-gray-700 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50">Huỷ</button>
              <button onClick={createShop} disabled={busy || !name.trim()} className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                {busy ? "Đang tạo..." : "Tạo cửa hàng"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
