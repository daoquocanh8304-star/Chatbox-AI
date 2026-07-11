"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Be_Vietnam_Pro } from "next/font/google";
import { motion, MotionConfig } from "motion/react";
import { LogoWordmark } from "@/FRONTEND/components/common/BrandLogo";

/* ============================================================
 * Trang chọn/quản lý cửa hàng — cầu nối từ landing sang dashboard.
 * Cùng ngôn ngữ thiết kế với trang chủ: dark zinc, accent blue→cyan,
 * nút pill, thẻ rounded-2xl, motion reveal + hover lift.
 * ============================================================ */

const beVietnam = Be_Vietnam_Pro({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin", "vietnamese"],
  display: "swap",
});

interface Shop {
  id: string;
  name: string;
  created_at?: string;
}

/* Icon stroke-2 — cùng idiom với toàn dự án */
function Icon({ d, size = 18, className = "" }: { d: React.ReactNode; size?: number; className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {d}
    </svg>
  );
}
const IC = {
  plus: (<><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></>),
  logout: (<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></>),
  store: (<><path d="M3 9l1-5h16l1 5" /><path d="M5 9v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" /><path d="M9 22V12h6v10" /></>),
  trash: (<><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>),
  arrow: (<><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></>),
};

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
    if (localStorage.getItem("selected_shop_id") === id) {
      localStorage.removeItem("selected_shop_id");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    localStorage.removeItem("auth_token");
    router.push("/");
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={`${beVietnam.className} relative min-h-[100dvh] overflow-x-clip bg-zinc-950 text-zinc-100 selection:bg-cyan-400/30`}>
        {/* Nền: lưới mờ + hai dải aurora — đồng bộ hero landing */}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_70%_50%_at_50%_0%,black,transparent)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -top-32 -left-24 w-[34rem] h-[34rem] rounded-full bg-blue-600/15 blur-3xl" />
          <div className="absolute -top-10 right-[-8rem] w-[30rem] h-[30rem] rounded-full bg-cyan-400/10 blur-3xl" />
        </div>

        {/* Header */}
        <header className="relative z-10 border-b border-white/5 bg-zinc-950/70 backdrop-blur">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <LogoWordmark size={32} />
              <span className="hidden sm:inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-sm text-zinc-300">
                Quản lý cửa hàng
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 px-1 text-[11px] font-bold text-white">{shops.length}</span>
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => { setShowCreate(true); setName(""); setError(null); }}
                className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110 active:scale-[0.98]"
              >
                <Icon d={IC.plus} size={15} />
                Tạo cửa hàng
              </button>
              {userName && <span className="hidden sm:inline text-sm text-zinc-400">{userName}</span>}
              <button
                onClick={logout}
                title="Đăng xuất"
                className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-400 hover:text-red-400 hover:border-red-400/30 transition-colors"
              >
                <Icon d={IC.logout} size={16} />
              </button>
            </div>
          </div>
        </header>

        {/* Body */}
        <main className="relative z-10 max-w-7xl mx-auto px-6 py-14">
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Chọn cửa hàng để vào quản lý
            </h1>
            <p className="mt-2 text-sm text-zinc-500">
              Mỗi cửa hàng là một chatbot riêng với cấu hình và hội thoại riêng.
            </p>
          </motion.div>

          {loading ? (
            <div className="mx-auto flex max-w-[1130px] flex-wrap justify-center gap-5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="shimmer-track h-64 w-[210px] rounded-2xl border border-white/8 bg-white/[0.03]" />
              ))}
            </div>
          ) : shops.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-md mx-auto text-center rounded-2xl border border-white/8 bg-white/[0.02] px-8 py-16"
            >
              <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-cyan-400/10 text-cyan-300">
                <Icon d={IC.store} size={30} />
              </div>
              <p className="text-zinc-300 font-medium">Chưa có cửa hàng nào</p>
              <p className="mt-1.5 text-sm text-zinc-500">Bấm &quot;Tạo cửa hàng&quot; để bắt đầu.</p>
            </motion.div>
          ) : (
            <div className="mx-auto flex max-w-[1130px] flex-wrap justify-center gap-5">
              {shops.map((s, i) => (
                <motion.div
                  key={s.id}
                  initial={{ opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className="group relative flex w-[210px] flex-col items-center rounded-2xl border border-white/8 bg-zinc-900/60 p-6 text-center transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/30 hover:shadow-lg hover:shadow-cyan-500/5"
                >
                  {/* Nút xoá — chỉ hiện khi còn từ 2 cửa hàng trở lên */}
                  {shops.length > 1 && (
                    <button
                      onClick={() => removeShop(s.id, s.name)}
                      title="Xoá cửa hàng"
                      className="absolute top-3 right-3 grid h-8 w-8 place-items-center rounded-lg text-zinc-600 opacity-0 transition-all hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100 focus:opacity-100"
                    >
                      <Icon d={IC.trash} size={15} />
                    </button>
                  )}
                  <div className="mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-blue-500/15 to-cyan-400/10 text-cyan-300 ring-1 ring-inset ring-white/10">
                    <Icon d={IC.store} size={28} />
                  </div>
                  <h3 className="font-semibold text-white">{s.name}</h3>
                  <p className="mt-1 mb-5 text-xs text-zinc-500">Tạo ngày {formatDate(s.created_at)}</p>
                  <button
                    onClick={() => chooseShop(s.id)}
                    className="group/btn mt-auto inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/15 transition hover:brightness-110 active:scale-[0.98]"
                  >
                    Chọn cửa hàng
                    <span className="transition-transform group-hover/btn:translate-x-0.5"><Icon d={IC.arrow} size={15} /></span>
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </main>

        {/* Create modal */}
        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 p-6 shadow-2xl shadow-black/60"
            >
              <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_60%_100%_at_50%_0%,rgba(34,211,238,0.13),transparent_70%)]" />
              <h2 className="relative mb-4 text-lg font-bold text-white">Tạo cửa hàng mới</h2>
              <label className="relative mb-1.5 block text-[13px] font-medium text-zinc-400">Tên cửa hàng</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && createShop()}
                placeholder="VD: Shop điện tử, Cửa hàng thời trang…"
                className="relative w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-cyan-400/30 focus:ring-2 focus:ring-cyan-400/40"
                autoFocus
              />
              {error && <p className="relative mt-3 text-xs text-red-400">{error}</p>}
              <div className="relative mt-4 flex gap-2">
                <button
                  onClick={() => setShowCreate(false)}
                  className="flex-1 rounded-full border border-white/15 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-white/30 hover:text-white"
                >
                  Huỷ
                </button>
                <button
                  onClick={createShop}
                  disabled={busy || !name.trim()}
                  className="flex-1 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
                >
                  {busy ? "Đang tạo..." : "Tạo cửa hàng"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
