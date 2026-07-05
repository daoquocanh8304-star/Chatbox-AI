"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type AuthTab = "login" | "register";

const SAVED_CREDS_KEY = "chatai_saved_creds";

function AuthModal({ defaultTab, onClose }: { defaultTab: AuthTab; onClose: () => void }) {
  const router = useRouter();
  const [tab, setTab] = useState<AuthTab>(defaultTab);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const savedCreds: { email: string; password: string } | null = typeof window !== "undefined"
    ? (() => { try { return JSON.parse(localStorage.getItem(SAVED_CREDS_KEY) ?? "null"); } catch { return null; } })()
    : null;

  const [login, setLogin] = useState({ email: "", password: "" });
  const [rememberMe, setRememberMe] = useState(false);
  const [reg, setReg] = useState({ name: "", email: "", password: "", confirm: "" });
  const [showSuggestion, setShowSuggestion] = useState(false);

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
    router.push("/dashboard");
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
    router.push("/dashboard");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md relative">
        {/* Close */}
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {/* Logo */}
        {(
        <div className="text-center pt-8 pb-2 px-8">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-900">
            {tab === "login" ? "Đăng nhập tài khoản" : "Tạo tài khoản miễn phí"}
          </h2>
        </div>
        )}

        {/* Tabs */}
        {<div className="flex mx-8 mt-4 mb-6 bg-gray-100 rounded-xl p-1">
          <button
            onClick={() => { setTab("login"); setError(""); setReg({ name: "", email: "", password: "", confirm: "" }); }}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${tab === "login" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
          >
            Đăng nhập
          </button>
          <button
            onClick={() => { setTab("register"); setError(""); setReg({ name: "", email: "", password: "", confirm: "" }); setLogin({ email: "", password: "" }); }}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${tab === "register" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
          >
            Đăng ký
          </button>
        </div>}

        {<div className="px-8 pb-8">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl px-4 py-3">{error}</div>
          )}

          {tab === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4" autoComplete="off">
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                <input
                  type="email" required placeholder="you@example.com" value={login.email}
                  autoComplete="off"
                  onChange={(e) => {
                    const val = e.target.value;
                    setLogin(f => ({ ...f, email: val }));
                    setShowSuggestion(!!savedCreds && val.length > 0 && savedCreds.email.toLowerCase().startsWith(val.toLowerCase()));
                  }}
                  onBlur={() => setTimeout(() => setShowSuggestion(false), 150)}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
                {showSuggestion && savedCreds && (
                  <button
                    type="button"
                    onMouseDown={() => {
                      setLogin({ email: savedCreds.email, password: savedCreds.password });
                      setShowSuggestion(false);
                    }}
                    className="absolute left-0 right-0 top-full mt-1 z-10 flex items-center gap-3 w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 shadow-lg hover:bg-blue-50 transition-colors text-left"
                  >
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-sm flex-shrink-0">
                      {savedCreds.email.charAt(0).toUpperCase()}
                    </div>
                    <p className="text-sm font-medium text-gray-900">{savedCreds.email}</p>
                  </button>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Mật khẩu</label>
                <input type="password" required placeholder="••••••••" value={login.password}
                  onChange={(e) => setLogin(f => ({ ...f, password: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-blue-600 accent-blue-600"
                />
                <span className="text-sm text-gray-600">Lưu đăng nhập</span>
              </label>
              <button type="submit" disabled={loading}
                className="w-full bg-blue-600 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors disabled:opacity-60"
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
                <label htmlFor="reg-name" className="block text-sm font-medium text-gray-700 mb-1.5">Họ và tên</label>
                <input id="reg-name" name="reg-name" type="text" required placeholder="Nguyễn Văn A" value={reg.name}
                  autoComplete="off"
                  onChange={(e) => setReg(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
              </div>
              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                <input id="reg-email" name="reg-email" type="text" inputMode="email" required placeholder="you@example.com" value={reg.email}
                  autoComplete="off"
                  onChange={(e) => setReg(f => ({ ...f, email: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
              </div>
              <div>
                <label htmlFor="reg-password" className="block text-sm font-medium text-gray-700 mb-1.5">Mật khẩu</label>
                <input id="reg-password" name="reg-password" type="password" required placeholder="Ít nhất 6 ký tự" value={reg.password}
                  autoComplete="new-password"
                  onChange={(e) => setReg(f => ({ ...f, password: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
              </div>
              <div>
                <label htmlFor="reg-confirm" className="block text-sm font-medium text-gray-700 mb-1.5">Xác nhận mật khẩu</label>
                <input id="reg-confirm" name="reg-confirm" type="password" required placeholder="Nhập lại mật khẩu" value={reg.confirm}
                  autoComplete="new-password"
                  onChange={(e) => setReg(f => ({ ...f, confirm: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                />
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-blue-600 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors disabled:opacity-60 mt-2"
              >
                {loading ? "Đang tạo tài khoản..." : "Tạo tài khoản miễn phí"}
              </button>
            </form>
          )}
        </div>}
      </div>
    </div>
  );
}

export default function Home() {
  const [authModal, setAuthModal] = useState<AuthTab | null>(null);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    if (!token) return;
    fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((data) => { if (data.user) router.replace("/dashboard"); })
      .catch(() => {});
  }, [router]);

  return (
    <div className="min-h-screen bg-white font-sans">
      {authModal && <AuthModal defaultTab={authModal} onClose={() => setAuthModal(null)} />}

      {/* Nav */}
      <nav className="border-b border-gray-100 px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <span className="font-bold text-gray-900 text-lg">ChatAI</span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm text-gray-600">
          <a href="#features" className="hover:text-blue-600 transition-colors">Tính năng</a>
          <a href="#how-it-works" className="hover:text-blue-600 transition-colors">Cách hoạt động</a>
          <a href="#pricing" className="hover:text-blue-600 transition-colors">Bảng giá</a>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setAuthModal("login")} className="text-sm text-gray-600 hover:text-gray-900 transition-colors px-4 py-2">
            Đăng nhập
          </button>
          <button onClick={() => setAuthModal("register")} className="bg-blue-600 text-white text-sm px-4 py-2 rounded-full hover:bg-blue-700 transition-colors font-medium">
            Dùng thử miễn phí
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-20 pb-24 text-center">
        <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
          <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
          Powered by Groq AI (Llama 3.3)
        </div>
        <h1 className="text-5xl md:text-6xl font-bold text-gray-900 leading-tight mb-6">
          Chatbot AI tư vấn khách hàng<br />
          <span className="text-blue-600">tự động 24/7</span> cho website của bạn
        </h1>
        <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-10 leading-relaxed">
          Nhúng AI vào website trong 5 phút. Tự động trả lời sản phẩm, giá cả, chính sách — không cần nhân viên trực.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <button
            onClick={() => setAuthModal("register")}
            className="bg-blue-600 text-white px-8 py-3.5 rounded-full font-semibold text-base hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 hover:shadow-blue-300"
          >
            Bắt đầu miễn phí →
          </button>
        </div>
        <p className="text-sm text-gray-400 mt-4">Miễn phí 14 ngày · Không cần thẻ tín dụng</p>

        {/* Widget preview */}
        <div className="mt-16 relative max-w-3xl mx-auto">
          <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-2xl border border-gray-200 p-8 shadow-xl">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-3 h-3 rounded-full bg-red-400"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
              <div className="w-3 h-3 rounded-full bg-green-400"></div>
              <div className="ml-4 bg-white rounded px-3 py-1 text-xs text-gray-400 flex-1 text-left">yourbusiness.com</div>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 h-48 flex items-center justify-center text-gray-300 text-sm relative overflow-hidden">
              <span>Website doanh nghiệp của bạn</span>
              <div className="absolute bottom-3 right-3 flex flex-col items-end gap-2">
                <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-3 text-xs text-gray-700 max-w-44 text-left">
                  Xin chào! Tôi có thể giúp gì cho bạn? 😊
                </div>
                <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center shadow-lg">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-blue-600 py-14">
        <div className="max-w-4xl mx-auto px-6 grid grid-cols-3 gap-8 text-center text-white">
          {[
            { value: "< 5 phút", label: "Thời gian tích hợp" },
            { value: "70%", label: "Giảm tải nhân viên hỗ trợ" },
            { value: "24/7", label: "Tự động trả lời" },
          ].map((s) => (
            <div key={s.label}>
              <p className="text-4xl font-bold mb-1">{s.value}</p>
              <p className="text-blue-200 text-sm">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-gray-900 mb-3">Tất cả những gì doanh nghiệp cần</h2>
          <p className="text-gray-500">Một công cụ, nhiều tính năng — không cần lập trình</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {features.map((f) => (
            <div key={f.title} className="border border-gray-100 rounded-2xl p-6 hover:border-blue-200 hover:shadow-md transition-all">
              <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-2xl mb-4">{f.icon}</div>
              <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-gray-50 py-20">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-gray-900 mb-3">Tích hợp trong 3 bước đơn giản</h2>
          </div>
          <div className="space-y-6">
            {steps.map((step, i) => (
              <div key={i} className="flex items-start gap-6 bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <div className="w-12 h-12 bg-blue-600 text-white rounded-xl flex items-center justify-center font-bold text-lg flex-shrink-0">{i + 1}</div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">{step.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{step.desc}</p>
                </div>
                <div className="text-3xl flex-shrink-0">{step.icon}</div>
              </div>
            ))}
          </div>
          <div className="text-center mt-10">
            <button onClick={() => setAuthModal("register")} className="bg-blue-600 text-white px-8 py-3.5 rounded-full font-semibold hover:bg-blue-700 transition-colors inline-block">
              Thử ngay miễn phí →
            </button>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="max-w-5xl mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-gray-900 mb-3">Bảng giá đơn giản</h2>
          <p className="text-gray-500">Trả theo tháng, hủy bất cứ lúc nào</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div key={plan.name} className={`rounded-2xl p-6 border-2 ${plan.highlight ? "border-blue-600 shadow-xl shadow-blue-100" : "border-gray-100"} relative`}>
              {plan.highlight && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-xs px-3 py-1 rounded-full font-medium">Phổ biến nhất</div>
              )}
              <p className="font-bold text-gray-900 text-lg mb-1">{plan.name}</p>
              <div className="flex items-baseline gap-1 mb-4">
                <span className="text-3xl font-bold text-gray-900">{plan.price}</span>
                {plan.price !== "Liên hệ" && <span className="text-gray-400 text-sm">/tháng</span>}
              </div>
              <ul className="space-y-2 mb-6">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                    {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => setAuthModal("register")}
                className={`block w-full text-center py-2.5 rounded-xl font-medium text-sm transition-colors ${plan.highlight ? "bg-blue-600 text-white hover:bg-blue-700" : "border border-gray-200 text-gray-700 hover:border-blue-300 hover:text-blue-600"}`}
              >
                {plan.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8 text-center text-sm text-gray-400">
        <p>© 2026 ChatAI Platform · Powered by Groq AI</p>
      </footer>
    </div>
  );
}

const features = [
  { icon: "🧠", title: "AI hiểu ngữ cảnh tiếng Việt", desc: "Powered by Groq AI (Llama 3.3) — hiểu câu hỏi tự nhiên, trả lời chính xác theo dữ liệu doanh nghiệp cung cấp." },
  { icon: "⚡", title: "Nhúng website chỉ 1 dòng code", desc: "Copy script tag, paste vào website là xong. Tương thích mọi nền tảng: WordPress, Shopify, HTML thuần." },
  { icon: "📦", title: "Đồng bộ sản phẩm & chính sách", desc: "Nhập danh sách sản phẩm, giá cả, chính sách đổi trả — AI tự động học và trả lời đúng thông tin của bạn." },
  { icon: "🎨", title: "Tuỳ chỉnh giao diện", desc: "Thay đổi tên, màu sắc, lời chào mừng cho phù hợp với thương hiệu của doanh nghiệp." },
  { icon: "📊", title: "Thống kê hội thoại", desc: "Xem lịch sử chat, câu hỏi phổ biến nhất, tỷ lệ hài lòng để cải thiện trải nghiệm khách hàng." },
  { icon: "🔒", title: "Bảo mật dữ liệu", desc: "Dữ liệu doanh nghiệp được mã hóa, không chia sẻ với bên thứ ba. Tuân thủ các tiêu chuẩn bảo mật." },
];

const steps = [
  { icon: "⚙️", title: "Cấu hình chatbot", desc: "Nhập thông tin cửa hàng, danh sách sản phẩm, chính sách. Tùy chỉnh tên và màu sắc widget theo thương hiệu." },
  { icon: "📋", title: "Lấy mã nhúng", desc: "Hệ thống tạo sẵn một đoạn script tag duy nhất. Copy mã này." },
  { icon: "🚀", title: "Paste vào website", desc: "Dán đoạn mã vào trước thẻ </body> trong website. Chatbot tự động xuất hiện và sẵn sàng phục vụ." },
];

const plans = [
  { name: "Starter", price: "299.000đ", highlight: false, features: ["1 website", "500 tin nhắn/tháng", "Sản phẩm không giới hạn", "Hỗ trợ email"], cta: "Bắt đầu" },
  { name: "Business", price: "699.000đ", highlight: true, features: ["3 website", "3.000 tin nhắn/tháng", "Tuỳ chỉnh giao diện", "Thống kê hội thoại", "Hỗ trợ ưu tiên"], cta: "Dùng thử 14 ngày" },
  { name: "Enterprise", price: "Liên hệ", highlight: false, features: ["Website không giới hạn", "Tin nhắn không giới hạn", "API tích hợp riêng", "SLA cam kết", "Hỗ trợ 24/7"], cta: "Liên hệ tư vấn" },
];
