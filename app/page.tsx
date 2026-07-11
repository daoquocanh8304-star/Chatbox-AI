"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Be_Vietnam_Pro } from "next/font/google";
import {
  motion,
  MotionConfig,
  useScroll,
  useTransform,
  useSpring,
  useMotionValue,
  useReducedMotion,
} from "motion/react";

/* ============================================================
 * LANDING PAGE — dark theme khóa toàn trang, accent duy nhất
 * blue→cyan (giữ nhận diện xanh của sản phẩm).
 * Quy tắc bo góc: nút = pill, thẻ/panel = rounded-2xl, input = rounded-xl.
 * Motion (motion/react): word-stagger hero, scroll-reveal spring,
 * parallax hero, vẽ đường timeline, nút magnetic — tất cả tự tắt
 * theo prefers-reduced-motion (MotionConfig reducedMotion="user").
 * ============================================================ */

const beVietnam = Be_Vietnam_Pro({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin", "vietnamese"],
  display: "swap",
});

type AuthTab = "login" | "register";

const SAVED_CREDS_KEY = "chatai_saved_creds";

/* ---------- Icons (stroke 2, cùng idiom với toàn dự án) ---------- */
function Icon({ d, size = 18, className = "" }: { d: React.ReactNode; size?: number; className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {d}
    </svg>
  );
}
const IC = {
  bolt: <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />,
  db: (<><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" /><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" /></>),
  store: (<><path d="M3 9l1-5h16l1 5" /><path d="M5 9v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" /><path d="M9 22V12h6v10" /></>),
  users: (<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>),
  plug: (<><path d="M9 2v6" /><path d="M15 2v6" /><path d="M12 17v5" /><path d="M5 8h14l-1 7a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4L5 8z" /></>),
  check: <polyline points="20 6 9 17 4 12" />,
  arrow: (<><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></>),
  receipt: (<><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1z" /><line x1="8" y1="8" x2="16" y2="8" /><line x1="8" y1="12" x2="16" y2="12" /></>),
  close: (<><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>),
  copy: (<><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>),
  eye: (<><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>),
  eyeOff: (<><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" /><line x1="1" y1="1" x2="23" y2="23" /></>),
};

/* ---------- Logo: bong bóng hội thoại + tia AI (đồng bộ app/icon.svg) ---------- */
function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id="lg-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b82f6" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="url(#lg-mark)" />
      <path d="M46 38a4 4 0 0 1-4 4H27l-9 8V18a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4z"
        fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M32 19.5l2.4 5.1 5.1 2.4-5.1 2.4-2.4 5.1-2.4-5.1-5.1-2.4 5.1-2.4z" fill="#fff" />
    </svg>
  );
}

function LogoWordmark({ size = 32, textCls = "text-lg" }: { size?: number; textCls?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className={`font-extrabold text-white tracking-tight ${textCls}`}>
        Chat<span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">AI</span>
      </span>
    </span>
  );
}

/* ---------- Thanh tiến độ cuộn (feedback vị trí đọc) ---------- */
function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });
  return (
    <motion.div
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2px] origin-left bg-gradient-to-r from-blue-500 to-cyan-400 z-50"
    />
  );
}

/* ---------- Reveal: hiện dần khi cuộn tới (spring, chạy 1 lần) ---------- */
function Reveal({
  children, className = "", delay = 0, y = 28,
}: { children: React.ReactNode; className?: string; delay?: number; y?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2, margin: "0px 0px -60px 0px" }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* ---------- Nút magnetic: hút nhẹ theo con trỏ (chỉ CTA cuối) ---------- */
function Magnetic({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 });

  return (
    <motion.div
      style={reduce ? undefined : { x: sx, y: sy }}
      onPointerMove={reduce ? undefined : (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * 0.22);
        y.set((e.clientY - r.top - r.height / 2) * 0.3);
      }}
      onPointerLeave={reduce ? undefined : () => { x.set(0); y.set(0); }}
      className="inline-block"
    >
      {children}
    </motion.div>
  );
}

/* ---------- Modal đăng nhập / đăng ký (logic giữ nguyên) ---------- */
function AuthModal({ defaultTab, onClose }: { defaultTab: AuthTab; onClose: () => void }) {
  const router = useRouter();
  const [tab, setTab] = useState<AuthTab>(defaultTab);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const savedCreds: { email: string; password: string } | null = typeof window !== "undefined"
    ? (() => { try { return JSON.parse(localStorage.getItem(SAVED_CREDS_KEY) ?? "null"); } catch { return null; } })()
    : null;

  // Tài khoản đã tick "ghi nhớ đăng nhập" trước đó → tự điền sẵn email + mật khẩu.
  const [login, setLogin] = useState(() =>
    savedCreds ? { email: savedCreds.email, password: savedCreds.password } : { email: "", password: "" }
  );
  const [rememberMe, setRememberMe] = useState(!!savedCreds);
  const [reg, setReg] = useState({ name: "", email: "", password: "", confirm: "" });
  const [showSuggestion, setShowSuggestion] = useState(false);
  const [showPw, setShowPw] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(login),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? "Đăng nhập thất bại"); setLoading(false); return; }
    localStorage.setItem("auth_token", data.token);
    if (rememberMe) {
      localStorage.setItem(SAVED_CREDS_KEY, JSON.stringify({ email: login.email, password: login.password }));
    }
    router.push("/chon-cua-hang");
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (reg.password !== reg.confirm) { setError("Mật khẩu xác nhận không khớp"); return; }
    setLoading(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: reg.name, email: reg.email, password: reg.password }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? "Đăng ký thất bại"); setLoading(false); return; }
    localStorage.setItem("auth_token", data.token);
    router.push("/chon-cua-hang");
  }

  const inputCls = "w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-cyan-400/40 focus:border-cyan-400/30 hover:border-white/20 transition";
  const labelCls = "block text-[13px] font-medium text-zinc-400 mb-1.5";

  const pwToggle = (
    <button type="button" onClick={() => setShowPw(v => !v)} tabIndex={-1}
      aria-label={showPw ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors">
      <Icon d={showPw ? IC.eyeOff : IC.eye} size={16} />
    </button>
  );

  return (
    <div className="ld-auth fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="ld-pop relative w-full max-w-md rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 shadow-2xl shadow-black/60">
        <div aria-hidden className="absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_60%_100%_at_50%_0%,rgba(34,211,238,0.13),transparent_70%)] pointer-events-none" />

        <button onClick={onClose} className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center rounded-full text-zinc-500 hover:text-white hover:bg-white/5 transition" aria-label="Đóng">
          <Icon d={IC.close} size={17} />
        </button>

        <div className="relative text-center pt-9 px-8">
          <div className="mx-auto mb-4 w-fit drop-shadow-[0_8px_24px_rgba(34,211,238,0.35)]">
            <LogoMark size={44} />
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            {tab === "login" ? "Chào mừng trở lại" : "Tạo tài khoản miễn phí"}
          </h2>
          <p className="text-[13px] text-zinc-500 mt-1.5">
            {tab === "login" ? "Đăng nhập để vào Dashboard quản trị" : "Gói Free 100 tin nhắn AI mỗi tháng, không cần thẻ"}
          </p>
        </div>

        <div className="relative flex mx-8 mt-6 mb-6 bg-white/[0.05] border border-white/5 rounded-full p-1">
          <div
            aria-hidden
            className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-white/10 border border-white/10 transition-transform duration-300 ease-[cubic-bezier(.16,1,.3,1)] ${tab === "register" ? "translate-x-full" : "translate-x-0"}`}
            style={{ left: 4 }}
          />
          <button
            onClick={() => { setTab("login"); setError(""); setReg({ name: "", email: "", password: "", confirm: "" }); }}
            className={`relative flex-1 py-2 text-sm font-medium rounded-full transition-colors ${tab === "login" ? "text-white" : "text-zinc-500 hover:text-zinc-300"}`}
          >
            Đăng nhập
          </button>
          <button
            onClick={() => { setTab("register"); setError(""); setReg({ name: "", email: "", password: "", confirm: "" }); setLogin({ email: "", password: "" }); }}
            className={`relative flex-1 py-2 text-sm font-medium rounded-full transition-colors ${tab === "register" ? "text-white" : "text-zinc-500 hover:text-zinc-300"}`}
          >
            Đăng ký
          </button>
        </div>

        <div className="relative px-8 pb-8">
          {error && (
            <div className="mb-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-xl px-4 py-3">{error}</div>
          )}

          {tab === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4" autoComplete="off">
              <div className="relative">
                <label className={labelCls}>Email</label>
                <input
                  type="email" required placeholder="you@example.com" value={login.email}
                  autoComplete="off"
                  onChange={(e) => {
                    const val = e.target.value;
                    setLogin(f => ({ ...f, email: val }));
                    setShowSuggestion(!!savedCreds && val.length > 0 && savedCreds.email.toLowerCase().startsWith(val.toLowerCase()));
                  }}
                  onBlur={() => setTimeout(() => setShowSuggestion(false), 150)}
                  className={inputCls}
                />
                {showSuggestion && savedCreds && (
                  <button
                    type="button"
                    onMouseDown={() => {
                      setLogin({ email: savedCreds.email, password: savedCreds.password });
                      setShowSuggestion(false);
                    }}
                    className="absolute left-0 right-0 top-full mt-1 z-10 flex items-center gap-3 w-full bg-zinc-800 border border-white/10 rounded-xl px-4 py-2.5 shadow-lg hover:bg-zinc-700 transition-colors text-left"
                  >
                    <div className="w-8 h-8 bg-cyan-400/15 rounded-full flex items-center justify-center text-cyan-300 font-bold text-sm shrink-0">
                      {savedCreds.email.charAt(0).toUpperCase()}
                    </div>
                    <p className="text-sm font-medium text-zinc-100">{savedCreds.email}</p>
                  </button>
                )}
              </div>
              <div>
                <label className={labelCls}>Mật khẩu</label>
                <div className="relative">
                  <input type={showPw ? "text" : "password"} required placeholder="••••••••" value={login.password}
                    onChange={(e) => setLogin(f => ({ ...f, password: e.target.value }))}
                    className={`${inputCls} pr-11`}
                  />
                  {pwToggle}
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-white/20 accent-cyan-400"
                />
                <span className="text-sm text-zinc-400">Lưu đăng nhập</span>
              </label>
              <button type="submit" disabled={loading}
                className="w-full bg-gradient-to-r from-blue-500 to-cyan-400 text-white py-2.5 rounded-full font-semibold text-sm hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60"
              >
                {loading ? "Đang đăng nhập..." : "Đăng nhập"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4" autoComplete="off">
              {/* Dummy fields: Chrome autofills these hidden inputs instead of the real ones */}
              <input type="text" tabIndex={-1} aria-hidden="true" style={{ display: "none" }} autoComplete="username" readOnly />
              <input type="password" tabIndex={-1} aria-hidden="true" style={{ display: "none" }} autoComplete="current-password" readOnly />
              <div>
                <label htmlFor="reg-name" className={labelCls}>Họ và tên</label>
                <input id="reg-name" name="reg-name" type="text" required placeholder="Nguyễn Văn A" value={reg.name}
                  autoComplete="off"
                  onChange={(e) => setReg(f => ({ ...f, name: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="reg-email" className={labelCls}>Email</label>
                <input id="reg-email" name="reg-email" type="text" inputMode="email" required placeholder="you@example.com" value={reg.email}
                  autoComplete="off"
                  onChange={(e) => setReg(f => ({ ...f, email: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="reg-password" className={labelCls}>Mật khẩu</label>
                <div className="relative">
                  <input id="reg-password" name="reg-password" type={showPw ? "text" : "password"} required placeholder="Ít nhất 6 ký tự" value={reg.password}
                    autoComplete="new-password"
                    onChange={(e) => setReg(f => ({ ...f, password: e.target.value }))}
                    className={`${inputCls} pr-11`}
                  />
                  {pwToggle}
                </div>
              </div>
              <div>
                <label htmlFor="reg-confirm" className={labelCls}>Xác nhận mật khẩu</label>
                <input id="reg-confirm" name="reg-confirm" type="password" required placeholder="Nhập lại mật khẩu" value={reg.confirm}
                  autoComplete="new-password"
                  onChange={(e) => setReg(f => ({ ...f, confirm: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-gradient-to-r from-blue-500 to-cyan-400 text-white py-2.5 rounded-full font-semibold text-sm hover:brightness-110 active:scale-[0.98] transition disabled:opacity-60 mt-2"
              >
                {loading ? "Đang tạo tài khoản..." : "Dùng thử miễn phí"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Hero: widget chat tự diễn cảnh AI chốt đơn ---------- */
interface DemoMsg { role: "user" | "ai"; text: string }
const DEMO_SCRIPT: DemoMsg[] = [
  { role: "user", text: "Còn tai nghe Sony WH-1000XM5 không shop?" },
  { role: "ai", text: "Dạ còn 7 chiếc ạ! Sony WH-1000XM5 (Mã: PK001), giá 7.990.000đ, bảo hành 12 tháng. Anh lấy một chiếc nhé? 😊" },
  { role: "user", text: "Lấy 1 cái. Mình là Nam, SĐT 0901 847 552" },
  { role: "ai", text: "Đơn hàng đã tạo thành công 🎉 Mã đơn DH-K4XQ2, tổng 7.990.000đ. TechShop sẽ gọi xác nhận trong hôm nay ạ!" },
];

function ChatDemo() {
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState(false);
  const [reduced, setReduced] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) { setReduced(true); setShown(DEMO_SCRIPT.length); return; }

    function later(fn: () => void, ms: number) {
      timers.current.push(setTimeout(fn, ms));
    }
    function playFrom(i: number) {
      if (i >= DEMO_SCRIPT.length) {
        later(() => { setShown(0); playFrom(0); }, 5000);
        return;
      }
      const isAi = DEMO_SCRIPT[i].role === "ai";
      if (isAi) {
        setTyping(true);
        later(() => { setTyping(false); setShown(i + 1); playFrom(i + 1); }, 1200);
      } else {
        later(() => { setShown(i + 1); playFrom(i + 1); }, 1100);
      }
    }
    playFrom(0);
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [shown, typing, reduced]);

  const orderDone = shown >= DEMO_SCRIPT.length;

  return (
    <div className="relative">
      <div aria-hidden className="absolute -inset-8 bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.14),transparent_65%)] blur-2xl" />
      <div className="relative bg-zinc-900/90 border border-white/10 rounded-2xl overflow-hidden shadow-2xl shadow-black/40 backdrop-blur">
        <div className="bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white text-xs font-bold">AI</div>
          <div>
            <p className="text-white font-semibold text-sm leading-none">Trợ lý TechShop</p>
            <p className="text-cyan-100 text-[11px] mt-1">Trực tuyến</p>
          </div>
        </div>
        <div ref={scrollRef} className="h-72 overflow-hidden p-4 space-y-3">
          {DEMO_SCRIPT.slice(0, shown).map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"} ld-msg`}>
              <div className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed ${
                m.role === "user"
                  ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-tr-sm"
                  : "bg-white/8 border border-white/10 text-zinc-200 rounded-tl-sm"
              }`}>
                {m.text}
              </div>
            </div>
          ))}
          {typing && (
            <div className="flex justify-start ld-msg">
              <div className="bg-white/8 border border-white/10 px-4 py-3 rounded-2xl rounded-tl-sm inline-flex gap-1.5">
                <span className="ld-dot w-1.5 h-1.5 bg-zinc-400 rounded-full" />
                <span className="ld-dot w-1.5 h-1.5 bg-zinc-400 rounded-full" style={{ animationDelay: "150ms" }} />
                <span className="ld-dot w-1.5 h-1.5 bg-zinc-400 rounded-full" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          )}
        </div>
      </div>
      <div className={`absolute -bottom-5 right-4 flex items-center gap-2 bg-zinc-900 border border-cyan-400/30 rounded-full pl-3 pr-4 py-2 shadow-lg shadow-black/40 transition-all duration-500 ${orderDone ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"}`}>
        <span className="text-cyan-300"><Icon d={IC.receipt} size={14} /></span>
        <span className="text-xs text-zinc-200 font-medium">Đơn DH-K4XQ2 vừa về Dashboard</span>
      </div>
    </div>
  );
}

/* ---------- Hero headline: từng chữ trồi lên theo tầng ---------- */
const HERO_WORDS = "Trợ lý AI bán hàng ngay trên website của bạn".split(" ");
// "bán hàng" (index 3, 4) nhấn bằng gradient accent
const ACCENT_WORDS = new Set([3, 4]);

function HeroHeadline() {
  return (
    <motion.h1
      className="text-4xl md:text-5xl font-extrabold text-white leading-[1.14] tracking-tight"
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.055, delayChildren: 0.1 } } }}
    >
      {HERO_WORDS.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden align-top pb-1 -mb-1">
          <motion.span
            className={`inline-block ${ACCENT_WORDS.has(i) ? "bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent" : ""}`}
            variants={{
              hidden: { y: "115%" },
              show: { y: 0, transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] } },
            }}
          >
            {w}&nbsp;
          </motion.span>
        </span>
      ))}
    </motion.h1>
  );
}

/* ---------- Khối mã nhúng: cửa sổ editor thu nhỏ + nút sao chép thật ---------- */
const EMBED_CODE = `<script src="https://chatai.vn/widget.js" data-key="chatai_pk_..." async></script>`;
function EmbedSnippet() {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(EMBED_CODE).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }).catch(() => {});
  }
  return (
    <div className="mt-14 max-w-3xl mx-auto">
      <div className="rounded-2xl border border-white/8 bg-zinc-950 overflow-hidden shadow-[0_24px_70px_-35px_rgba(34,211,238,0.25)]">
        {/* thanh tiêu đề giả lập cửa sổ editor */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/5 bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5" aria-hidden>
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
            </div>
            <span className="font-mono text-xs text-zinc-500">index.html</span>
          </div>
          <button
            onClick={copy}
            className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border transition ${
              copied
                ? "border-emerald-400/30 text-emerald-300"
                : "border-white/10 text-zinc-400 hover:text-white hover:border-white/25"
            }`}
          >
            <Icon d={copied ? IC.check : IC.copy} size={13} />
            {copied ? "Đã sao chép" : "Sao chép"}
          </button>
        </div>
        <div className="px-5 py-4 font-mono text-[13px] text-zinc-300 overflow-x-auto whitespace-nowrap">
          <span className="text-cyan-300">{"<script"}</span> src=<span className="text-emerald-300">&quot;https://chatai.vn/widget.js&quot;</span> data-key=<span className="text-emerald-300">&quot;chatai_pk_...&quot;</span> async<span className="text-cyan-300">{"></script>"}</span>
        </div>
      </div>
      <p className="text-center text-sm text-zinc-500 mt-4">
        Một thẻ script duy nhất. Không cần SDK, không cần sửa backend.
      </p>
    </div>
  );
}

/* ============================ TRANG ============================ */
export default function Home() {
  const [authModal, setAuthModal] = useState<AuthTab | null>(null);

  // Parallax hero: khung chat + quầng sáng trôi lệch pha khi cuộn
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const chatY = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const auroraY = useTransform(scrollYProgress, [0, 1], [0, -80]);

  useEffect(() => {
    // Bị middleware đá về vì chưa đăng nhập → mở sẵn modal đăng nhập
    if (new URLSearchParams(window.location.search).get("auth") === "login") {
      localStorage.removeItem("auth_token"); // token phía client cũng đã vô hiệu
      setAuthModal("login");
      window.history.replaceState(null, "", "/"); // dọn ?auth=login khỏi thanh địa chỉ
    }
    // KHÔNG tự động vào dashboard dù đã đăng nhập/ghi nhớ — luôn giữ ở trang chủ.
    // Người dùng chủ động bấm "Đăng nhập" mới vào; tài khoản đã ghi nhớ sẽ tự điền sẵn.
  }, []);

  const openSignup = () => setAuthModal("register");

  return (
    <MotionConfig reducedMotion="user">
    <div className={`${beVietnam.className} min-h-[100dvh] bg-zinc-950 text-zinc-100 selection:bg-cyan-400/30 overflow-x-clip`}>
      <style>{`
        /* Chrome autofill sơn nền sáng lên input — ép giữ nền tối + chữ sáng */
        .ld-auth input:-webkit-autofill,
        .ld-auth input:-webkit-autofill:hover,
        .ld-auth input:-webkit-autofill:focus {
          -webkit-box-shadow: 0 0 0 1000px #1c1c20 inset;
          -webkit-text-fill-color: #f4f4f5;
          caret-color: #f4f4f5;
          border-radius: 12px;
          transition: background-color 999999s ease-out;
        }
        /* nền chấm bi mờ cho section quy trình */
        .ld-dots {
          background-image: radial-gradient(rgba(255,255,255,0.055) 1px, transparent 1px);
          background-size: 26px 26px;
          mask-image: radial-gradient(ellipse 75% 90% at 50% 40%, black, transparent);
        }
        /* neo section không bị nav dính che mất khi cuộn tới */
        html { scroll-padding-top: 76px; }
        @media (prefers-reduced-motion: no-preference) {
          /* bấm link nav trượt mượt xuống section thay vì nhảy cụp */
          html { scroll-behavior: smooth; }
          @keyframes ldPop { from { opacity: 0; transform: translateY(10px) scale(.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
          .ld-auth { animation: ldPop .18s ease-out; }
          .ld-pop { animation: ldPop .3s cubic-bezier(.16,1,.3,1); }
          @keyframes ldRise { from { opacity: 0; transform: translateY(22px); } to { opacity: 1; transform: translateY(0); } }
          .ld-msg { animation: ldRise .35s cubic-bezier(.16,1,.3,1); }
          @keyframes ldBounce { 0%,80%,100% { transform: translateY(0); } 40% { transform: translateY(-4px); } }
          .ld-dot { animation: ldBounce 1s infinite; }
          /* aurora: hai dải sáng trôi rất chậm sau hero */
          @keyframes ldDriftA {
            0%   { transform: translate(0, 0) scale(1); }
            50%  { transform: translate(60px, 30px) scale(1.15); }
            100% { transform: translate(0, 0) scale(1); }
          }
          @keyframes ldDriftB {
            0%   { transform: translate(0, 0) scale(1.1); }
            50%  { transform: translate(-70px, -20px) scale(1); }
            100% { transform: translate(0, 0) scale(1.1); }
          }
          .ld-aurora-a { animation: ldDriftA 16s ease-in-out infinite; }
          .ld-aurora-b { animation: ldDriftB 20s ease-in-out infinite; }
          /* viền tia sáng chạy quanh ô bento chính */
          @property --ld-angle { syntax: "<angle>"; initial-value: 0deg; inherits: false; }
          @keyframes ldSpin { to { --ld-angle: 360deg; } }
          .ld-beam::before {
            content: "";
            position: absolute;
            inset: 0;
            border-radius: 1rem;
            padding: 1px;
            background: conic-gradient(from var(--ld-angle),
              transparent 0deg, transparent 300deg,
              rgba(34,211,238,.8) 335deg, rgba(59,130,246,.6) 350deg, transparent 360deg);
            -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
            -webkit-mask-composite: xor;
            mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
            mask-composite: exclude;
            animation: ldSpin 7s linear infinite;
            pointer-events: none;
          }
        }
      `}</style>

      <ScrollProgress />
      {authModal && <AuthModal defaultTab={authModal} onClose={() => setAuthModal(null)} />}

      {/* ---------- Nav ---------- */}
      <nav className="sticky top-0 z-40 bg-zinc-950/80 backdrop-blur border-b border-white/5">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" aria-label="Về trang chủ ChatAI" className="rounded-lg focus-visible:outline-2 focus-visible:outline-cyan-400/60">
            <LogoWordmark size={32} />
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm text-zinc-400">
            <a href="#features" className="hover:text-white transition-colors">Tính năng</a>
            <a href="#how-it-works" className="hover:text-white transition-colors">Cách hoạt động</a>
            <a href="#pricing" className="hover:text-white transition-colors">Bảng giá</a>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setAuthModal("login")} className="text-sm text-zinc-300 hover:text-white transition-colors px-3 py-2">
              Đăng nhập
            </button>
            <button onClick={openSignup} className="bg-gradient-to-r from-blue-500 to-cyan-400 text-white text-sm px-4 py-2 rounded-full hover:brightness-110 active:scale-[0.98] transition font-medium">
              Dùng thử miễn phí
            </button>
          </div>
        </div>
      </nav>

      {/* ---------- Hero ---------- */}
      <section ref={heroRef} className="relative overflow-hidden">
        {/* lưới nền + aurora hai dải trôi chậm */}
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" />
        <motion.div aria-hidden style={{ y: auroraY }} className="absolute inset-0 pointer-events-none">
          <div className="ld-aurora-a absolute -top-32 -left-24 w-[34rem] h-[34rem] rounded-full bg-blue-600/15 blur-3xl" />
          <div className="ld-aurora-b absolute top-10 right-[-8rem] w-[30rem] h-[30rem] rounded-full bg-cyan-400/10 blur-3xl" />
        </motion.div>

        <div className="relative max-w-6xl mx-auto px-6 pt-16 pb-24 lg:pt-24 grid lg:grid-cols-2 gap-14 items-center">
          <div>
            <HeroHeadline />
            <motion.p
              className="text-lg text-zinc-400 mt-6 max-w-md leading-relaxed"
              initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              Nhúng một dòng mã. AI tư vấn từ dữ liệu thật của cửa hàng và tự chốt đơn 24/7.
            </motion.p>
            <motion.div
              className="flex flex-wrap items-center gap-4 mt-9"
              initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.65, ease: [0.16, 1, 0.3, 1] }}
            >
              <button
                onClick={openSignup}
                className="group bg-gradient-to-r from-blue-500 to-cyan-400 text-white pl-7 pr-6 py-3.5 rounded-full font-semibold hover:brightness-110 active:scale-[0.98] transition inline-flex items-center gap-2 shadow-lg shadow-cyan-500/15"
              >
                Dùng thử miễn phí
                <span className="group-hover:translate-x-0.5 transition-transform"><Icon d={IC.arrow} size={16} /></span>
              </button>
              <a href="#how-it-works" className="text-zinc-300 hover:text-white font-medium px-2 py-3.5 transition-colors">
                Xem cách hoạt động
              </a>
            </motion.div>
          </div>
          <motion.div
            style={{ y: chatY }}
            initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <ChatDemo />
          </motion.div>
        </div>
      </section>

      {/* ---------- Dải số liệu (sự thật sản phẩm) ---------- */}
      <section className="border-y border-white/5 bg-zinc-900/40 relative">
        <div aria-hidden className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
        <div className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-3 gap-6 text-center">
          {[
            { value: "1 dòng mã", label: "để nhúng vào website" },
            { value: "24/7", label: "AI trực và trả lời khách" },
            { value: "0đ", label: "bắt đầu với gói Free" },
          ].map((s, i) => (
            <Reveal key={s.label} delay={i * 0.08}>
              <p className="text-2xl md:text-3xl font-bold text-white">{s.value}</p>
              <p className="text-zinc-500 text-sm mt-1">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- Tính năng: bento 6 ô ---------- */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-24">
        <Reveal className="max-w-xl mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight">Không chỉ trả lời. Bán được hàng.</h2>
          <p className="text-zinc-400 mt-3">Mọi thứ doanh nghiệp cần, trong một nền tảng, không cần lập trình.</p>
        </Reveal>

        <div className="grid md:grid-cols-3 gap-4">
          {/* Ô lớn: AI chốt đơn — viền tia sáng chạy quanh */}
          <Reveal className="md:col-span-2">
            <div className="ld-beam relative rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-blue-500/10 via-zinc-900 to-zinc-900 p-7 flex flex-col justify-between min-h-56 h-full transition-transform duration-300 hover:-translate-y-1">
              <div className="w-10 h-10 rounded-xl bg-cyan-400/10 text-cyan-300 flex items-center justify-center mb-5"><Icon d={IC.bolt} /></div>
              <div>
                <h3 className="font-semibold text-white text-lg mb-2">AI tự chốt đơn hàng trong hội thoại</h3>
                <p className="text-zinc-400 text-sm leading-relaxed max-w-lg">
                  Khách xác nhận mua, AI tạo đơn thật: ghi vào sổ đơn hàng, trừ tồn kho, lưu hồ sơ khách.
                  Giá luôn do hệ thống tính từ dữ liệu, AI không tự quyết.
                </p>
              </div>
            </div>
          </Reveal>

          {[
            { icon: IC.db, title: "Trả lời từ dữ liệu thật", desc: "Sản phẩm, giá, tồn kho, chính sách đọc trực tiếp từ dữ liệu bạn nhập. Sửa ở Dashboard, bot cập nhật ngay." },
            { icon: IC.store, title: "Nhiều cửa hàng, một tài khoản", desc: "Mỗi cửa hàng là một chatbot riêng: dữ liệu riêng, khóa nhúng riêng, hộp hội thoại riêng." },
            { icon: IC.users, title: "Người và AI cùng trực", desc: "Nhân viên tiếp quản hội thoại bất cứ lúc nào, khách thấy tin nhắn trong vài giây và phân biệt được người thật." },
          ].map((f, i) => (
            <Reveal key={f.title} delay={0.05 + i * 0.06}>
              <div className="rounded-2xl border border-white/8 bg-zinc-900/60 p-7 h-full transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/25">
                <div className="w-10 h-10 rounded-xl bg-white/5 text-zinc-300 flex items-center justify-center mb-5"><Icon d={f.icon} /></div>
                <h3 className="font-semibold text-white mb-2">{f.title}</h3>
                <p className="text-zinc-400 text-sm leading-relaxed">{f.desc}</p>
              </div>
            </Reveal>
          ))}

          {/* Ô rộng: API mở */}
          <Reveal className="md:col-span-2" delay={0.1}>
            <div className="rounded-2xl border border-white/8 bg-zinc-900 p-7 flex flex-col md:flex-row md:items-center gap-6 h-full transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/25">
              <div className="flex-1">
                <div className="w-10 h-10 rounded-xl bg-white/5 text-zinc-300 flex items-center justify-center mb-5"><Icon d={IC.plug} /></div>
                <h3 className="font-semibold text-white mb-2">API mở cho hệ thống của bạn</h3>
                <p className="text-zinc-400 text-sm leading-relaxed">Phần mềm kho tự đồng bộ sản phẩm sang, CRM tự kéo hội thoại về, bằng khóa bí mật riêng.</p>
              </div>
              <div className="bg-zinc-950 border border-white/8 rounded-xl p-4 font-mono text-[12px] leading-6 text-zinc-400 md:w-72 shrink-0">
                <p><span className="text-cyan-300">POST</span> /api/v1/products</p>
                <p><span className="text-cyan-300">GET</span>&nbsp; /api/v1/conversations</p>
                <p className="text-zinc-600">Authorization: Bearer sk_...</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- Cách hoạt động: 3 bước, đường nối tự vẽ ---------- */}
      <section id="how-it-works" className="relative border-t border-white/5 bg-zinc-900/30 py-24">
        <div aria-hidden className="ld-dots absolute inset-0 pointer-events-none" />
        <div className="relative max-w-5xl mx-auto px-6">
          <Reveal>
            <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight text-center mb-16">
              Lên sóng trong 5 phút
            </h2>
          </Reveal>

          <div className="grid md:grid-cols-3 gap-10 relative">
            {[
              { n: "1", title: "Nhập dữ liệu cửa hàng", desc: "Sản phẩm, giá, chính sách, câu hỏi thường gặp. Nhập tay hoặc đồng bộ từ file Excel." },
              { n: "2", title: "Lấy mã nhúng", desc: "Hệ thống cấp sẵn một khóa công khai gắn trong một thẻ script duy nhất." },
              { n: "3", title: "Dán vào website", desc: "Dán trước thẻ đóng body. Bong bóng chat xuất hiện, AI bắt đầu phục vụ khách." },
            ].map((s, i) => (
              <Reveal key={s.n} delay={0.15 + i * 0.18}>
                <div className="relative text-center md:text-left">
                  <div className="relative mb-5 flex justify-center md:justify-start">
                    <div className="w-12 h-12 rounded-full bg-zinc-950 border border-cyan-400/40 text-cyan-300 font-bold flex items-center justify-center relative z-10 shadow-[0_0_24px_rgba(34,211,238,0.15)]">
                      {s.n}
                    </div>
                    {/* đoạn nối tự vẽ sang vòng số kế tiếp — đo từ mép vòng này tới mép vòng kia
                        (gap-10 = 40px; chừa 12px đệm mỗi đầu) nên không còn hụt/thò như vẽ đè theo % */}
                    {i < 2 && (
                      <div aria-hidden className="hidden md:block absolute top-1/2 -translate-y-1/2 left-[60px] w-[calc(100%-32px)] h-px">
                        <motion.div
                          className="h-full bg-gradient-to-r from-cyan-400/60 to-blue-500/25 origin-left"
                          initial={{ scaleX: 0 }}
                          whileInView={{ scaleX: 1 }}
                          viewport={{ once: true, amount: 1 }}
                          transition={{ duration: 0.65, delay: 0.5 + i * 0.55, ease: [0.16, 1, 0.3, 1] }}
                        />
                      </div>
                    )}
                  </div>
                  <h3 className="font-semibold text-white mb-2">{s.title}</h3>
                  <p className="text-zinc-400 text-sm leading-relaxed">{s.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.2}>
            <EmbedSnippet />
          </Reveal>
        </div>
      </section>

      {/* ---------- Bảng giá: đúng 2 gói THẬT ---------- */}
      <section id="pricing" className="max-w-4xl mx-auto px-6 py-24">
        <Reveal className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight mb-3">Hai gói, minh bạch</h2>
          <p className="text-zinc-400">Tính theo tin nhắn AI mỗi cửa hàng mỗi tháng. Đổi gói bất cứ lúc nào.</p>
        </Reveal>
        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          {[
            {
              name: "Free", price: "0đ", per: "/tháng", highlight: false,
              features: ["100 tin nhắn AI / cửa hàng / tháng", "Không giới hạn số cửa hàng", "Widget nhúng + quản lý hội thoại", "AI chốt đơn, quản lý đơn và khách"],
            },
            {
              name: "Pro", price: "299.000đ", per: "/tháng", highlight: true,
              features: ["5.000 tin nhắn AI / cửa hàng / tháng", "Không giới hạn số cửa hàng", "Widget nhúng + quản lý hội thoại", "AI chốt đơn, quản lý đơn và khách", "Ưu tiên hỗ trợ"],
            },
          ].map((plan, i) => (
            <Reveal key={plan.name} delay={i * 0.1} className="h-full">
              <div
                className={`rounded-2xl p-7 flex flex-col h-full transition-transform duration-300 hover:-translate-y-1 ${
                  plan.highlight
                    ? "border border-transparent [background:linear-gradient(#18181b,#18181b)_padding-box,linear-gradient(135deg,#3b82f6,#22d3ee)_border-box] shadow-xl shadow-cyan-500/10"
                    : "border border-white/8 bg-zinc-900/60"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <p className="font-bold text-white text-lg">{plan.name}</p>
                  {plan.highlight && (
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-cyan-400/15 text-cyan-300">Phổ biến nhất</span>
                  )}
                </div>
                <div className="flex items-baseline gap-1 mb-6">
                  <span className="text-3xl font-bold text-white">{plan.price}</span>
                  <span className="text-zinc-500 text-sm">{plan.per}</span>
                </div>
                <ul className="space-y-3 mb-8 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-zinc-300">
                      <span className="text-cyan-300 mt-0.5 shrink-0"><Icon d={IC.check} size={14} /></span>
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={openSignup}
                  className={`block w-full text-center py-2.5 rounded-full font-medium text-sm transition active:scale-[0.98] ${
                    plan.highlight
                      ? "bg-gradient-to-r from-blue-500 to-cyan-400 text-white hover:brightness-110"
                      : "border border-white/15 text-zinc-200 hover:border-cyan-400/50 hover:text-white"
                  }`}
                >
                  Dùng thử miễn phí
                </button>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal delay={0.15}>
          <p className="text-center text-zinc-600 text-xs mt-6">Hết hạn mức, bot mời khách liên hệ trực tiếp thay vì ngừng phục vụ đột ngột.</p>
        </Reveal>
      </section>

      {/* ---------- CTA cuối: nút magnetic ---------- */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-2xl border border-white/8 bg-gradient-to-br from-blue-600/20 via-zinc-900 to-zinc-900 px-8 py-16 text-center">
            <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.12),transparent_60%)]" />
            <div aria-hidden className="ld-dots absolute inset-0 opacity-60" />
            <div className="relative">
              <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight mb-4">
                Khách đang chờ trên website của bạn
              </h2>
              <p className="text-zinc-400 max-w-md mx-auto mb-8">Tạo tài khoản, nhập dữ liệu, dán một dòng mã. AI bắt đầu bán hàng từ hôm nay.</p>
              <Magnetic>
                <button
                  onClick={openSignup}
                  className="bg-gradient-to-r from-blue-500 to-cyan-400 text-white px-8 py-3.5 rounded-full font-semibold hover:brightness-110 active:scale-[0.98] transition shadow-lg shadow-cyan-500/20"
                >
                  Dùng thử miễn phí
                </button>
              </Magnetic>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className="border-t border-white/5 py-10">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Link href="/" aria-label="Về trang chủ ChatAI">
            <LogoWordmark size={24} textCls="text-base" />
          </Link>
          <p className="text-sm text-zinc-600">© 2026 ChatAI Platform</p>
        </div>
      </footer>
    </div>
    </MotionConfig>
  );
}
