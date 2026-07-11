"use client";

import { useState, useRef, useEffect, useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import { useShop } from "@/FRONTEND/context/ShopContext";

interface Message { role: "user" | "assistant"; content: string }

const TOP_TABS = ["Cấu hình AI", "Nhúng", "Thống số", "Nâng cao"] as const;
type TopTab = (typeof TOP_TABS)[number];

const TONE_OPTIONS = [
  { value: "friendly", label: "Thân thiện", desc: "Cởi mở, có emoji", icon: "😊" },
  { value: "professional", label: "Chuyên nghiệp", desc: "Rõ ràng, súc tích", icon: "💼" },
  { value: "playful", label: "Vui tươi", desc: "Năng động, gần gũi", icon: "🎉" },
  { value: "formal", label: "Trang trọng", desc: "Kính ngữ, lịch sự", icon: "🎩" },
];

const LANGUAGE_OPTIONS = [
  { value: "vi", label: "Tiếng Việt", flag: "🇻🇳" },
  { value: "en", label: "Tiếng Anh", flag: "🇬🇧" },
  { value: "auto", label: "Tự động", flag: "🌐" },
];

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
}

export default function NhanVienAI() {
  const { selectedShopId } = useShop();
  const [topTab, setTopTab] = useState<TopTab>("Cấu hình AI");
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  const [agentName, setAgentName] = useState("TechShop AI");
  const [greeting, setGreeting] = useState("Xin chào! Tôi có thể giúp gì cho bạn? 😊");
  const [situation, setSituation] = useState("");
  const [style, setStyle] = useState("");
  const [language, setLanguage] = useState("vi");
  const [tone, setTone] = useState("friendly");
  const [advanced, setAdvanced] = useState("");
  const [configLoaded, setConfigLoaded] = useState(false);

  const [stats, setStats] = useState<{ total_conversations: number; conversations_month: number; messages_month: number; resolution_rate: number } | null>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // block: "nearest" → chỉ cuộn khung tin nhắn, không kéo cả trang theo
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);

  const loadConfig = useCallback(async () => {
    if (!selectedShopId) return;
    const token = getToken();
    const res = await fetch(`/api/ai-config?shop=${selectedShopId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const { config } = await res.json();
    if (config) {
      setAgentName(config.agent_name ?? "TechShop AI");
      setGreeting(config.greeting ?? "Xin chào! Tôi có thể giúp gì cho bạn? 😊");
      setSituation(config.situation ?? "");
      setStyle(config.style ?? "");
      setLanguage(config.language ?? "vi");
      setTone(config.tone ?? "friendly");
      setAdvanced(config.advanced ?? "");
    }
    setConfigLoaded(true);
  }, [selectedShopId]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  // Khóa nhúng công khai (pk_) của cửa hàng — để tab "Nhúng" hiện mã đã gắn sẵn key thật
  const [widgetKey, setWidgetKey] = useState<string | null>(null);
  useEffect(() => {
    if (!selectedShopId) return;
    setWidgetKey(null);
    const token = getToken();
    fetch(`/api/widget-key?shop=${selectedShopId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setWidgetKey(d?.key_full ?? null))
      .catch(() => {});
  }, [selectedShopId]);

  // Tải số liệu thật cho tab "Thống số"
  useEffect(() => {
    if (topTab !== "Thống số" || !selectedShopId) return;
    const token = getToken();
    fetch(`/api/stats?shop=${selectedShopId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setStats({
          total_conversations: d.total_conversations ?? 0,
          conversations_month: d.kpis?.conversations_month ?? 0,
          messages_month: d.kpis?.messages_month ?? 0,
          resolution_rate: d.resolution_rate ?? 0,
        });
      })
      .catch(() => {});
  }, [topTab, selectedShopId]);

  useEffect(() => {
    if (configLoaded) {
      setMessages([{ role: "assistant", content: greeting || "Xin chào! Tôi có thể giúp gì cho bạn?" }]);
    }
  }, [configLoaded, greeting]);

  async function saveConfig() {
    setSaving(true);
    const token = getToken();
    await fetch("/api/ai-config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ shopId: selectedShopId, agent_name: agentName, greeting, situation, style, language, tone, advanced }),
    });
    setSaving(false);
    setSavedOk(true);
    setTimeout(() => setSavedOk(false), 2500);
  }

  async function sendMessage() {
    const text = input.trim();
    if (!text || loading) return;
    const userMsg: Message = { role: "user", content: text };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput("");
    setLoading(true);
    setMessages([...updated, { role: "assistant", content: "" }]);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updated,
          shopId: selectedShopId,
          config: { agent_name: agentName, language, tone, situation, style, advanced },
        }),
      });
      if (!res.ok) throw new Error();
      const reader = res.body!.getReader();
      const dec = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        for (const line of dec.decode(value, { stream: true }).split("\n")) {
          if (!line.startsWith("data: ")) continue;
          const d = line.slice(6);
          if (d === "[DONE]") break;
          try {
            const p = JSON.parse(d);
            if (p.text) {
              acc += p.text;
              setMessages((prev) => {
                const u = [...prev];
                u[u.length - 1] = { role: "assistant", content: acc };
                return u;
              });
            }
          } catch { /* skip */ }
        }
      }
    } catch {
      setMessages((prev) => {
        const u = [...prev];
        u[u.length - 1] = { role: "assistant", content: "Lỗi kết nối. Vui lòng thử lại." };
        return u;
      });
    } finally {
      setLoading(false);
    }
  }

  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "https://ten-mien-cua-ban.com"
  );
  const embedCode = `<script src="${origin}/widget.js" data-key="${widgetKey ?? "chatai_pk_..."}" async></script>`;

  function copyEmbed() {
    navigator.clipboard.writeText(embedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    // Neo chiều cao theo viewport (header 64px + thanh cửa hàng + padding ≈ 140px)
    // → khung chat cố định, tin nhắn dài tự cuộn bên trong thay vì kéo giãn trang
    <div className="flex h-[calc(100vh-140px)] flex-col overflow-hidden">
      <div className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-5 flex items-center h-12 flex-shrink-0">
        <div className="flex items-center gap-1">
          {TOP_TABS.map((tab) => (
            <button key={tab} onClick={() => setTopTab(tab)}
              className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 ${topTab === tab ? "border-blue-600 text-blue-700 dark:text-blue-400" : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"}`}>
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Cấu hình AI */}
      {topTab === "Cấu hình AI" && (
        <div className="flex-1 grid grid-cols-3 overflow-hidden divide-x divide-gray-100 dark:divide-gray-700">
          {/* Col 1: Settings */}
          <div className="flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800">
              <h2 className="font-semibold text-gray-900 dark:text-white">Thiết lập AI Agent</h2>
              <p className="text-gray-400 dark:text-gray-500 text-[11px] mt-0.5">Tuỳ chỉnh AI phù hợp với doanh nghiệp</p>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-gray-50 dark:bg-gray-900">

              {/* Tên Agent */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700 flex items-center gap-2">
                  <span className="text-blue-500 font-bold text-sm">#</span>
                  <span className="font-medium text-gray-900 dark:text-white text-xs">Tên AI Agent</span>
                </div>
                <div className="p-3">
                  <input type="text" value={agentName} onChange={(e) => setAgentName(e.target.value)}
                    placeholder="VD: TechShop AI, Trợ lý Bán hàng..."
                    className="w-full bg-transparent text-xs text-gray-700 dark:text-gray-200 outline-none placeholder-gray-400 dark:placeholder-gray-500" />
                </div>
              </div>

              {/* Ngôn ngữ */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700 flex items-center gap-2">
                  <span className="text-blue-500 font-bold text-sm">#</span>
                  <span className="font-medium text-gray-900 dark:text-white text-xs">Ngôn ngữ trả lời</span>
                </div>
                <div className="p-3 flex gap-2">
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <button key={opt.value} onClick={() => setLanguage(opt.value)}
                      className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-lg border text-xs font-medium transition-all ${language === opt.value ? "border-blue-600 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400" : "border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-500"}`}>
                      <span className="text-lg">{opt.flag}</span>
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Giọng điệu */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700 flex items-center gap-2">
                  <span className="text-blue-500 font-bold text-sm">#</span>
                  <span className="font-medium text-gray-900 dark:text-white text-xs">Giọng điệu AI</span>
                </div>
                <div className="p-3 grid grid-cols-2 gap-2">
                  {TONE_OPTIONS.map((opt) => (
                    <button key={opt.value} onClick={() => setTone(opt.value)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-left transition-all ${tone === opt.value ? "border-blue-600 bg-blue-50 dark:bg-blue-900/20" : "border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500"}`}>
                      <span className="text-base">{opt.icon}</span>
                      <div>
                        <p className={`text-xs font-medium ${tone === opt.value ? "text-blue-700 dark:text-blue-400" : "text-gray-700 dark:text-gray-300"}`}>{opt.label}</p>
                        <p className="text-[10px] text-gray-400 dark:text-gray-500">{opt.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Tình huống đặc biệt */}
              <PromptSection title="Tình huống đặc biệt" value={situation} onChange={setSituation} maxLen={400}
                placeholder="VD: Khi khách hỏi giá bulk thì chuyển sang hotline..." />

              {/* Phong cách bổ sung */}
              <PromptSection title="Hướng dẫn phong cách" value={style} onChange={setStyle} maxLen={400}
                placeholder="VD: Luôn gợi ý 2-3 sản phẩm liên quan khi tư vấn..." />

              {/* Hướng dẫn nâng cao */}
              <CollapsibleSection title="Hướng dẫn nâng cao" optional>
                <textarea rows={3} value={advanced} onChange={(e) => setAdvanced(e.target.value)}
                  placeholder="Hướng dẫn bổ sung cho các trường hợp đặc biệt..."
                  className="w-full bg-white dark:bg-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-xs resize-none focus:outline-none focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 placeholder-gray-400" />
              </CollapsibleSection>

              <button onClick={saveConfig} disabled={saving}
                className={`w-full py-2.5 rounded-xl text-sm font-medium transition-all ${savedOk ? "bg-green-600 text-white" : "bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60"}`}>
                {saving ? "Đang lưu..." : savedOk ? "✓ Đã lưu thành công!" : "Lưu cấu hình"}
              </button>
            </div>
          </div>

          {/* Col 2: Data sources */}
          <div className="flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800">
              <h2 className="font-semibold text-gray-900 dark:text-white">Nguồn dữ liệu</h2>
              <p className="text-gray-400 dark:text-gray-500 text-[11px] mt-0.5">Cung cấp dữ liệu sản phẩm để huấn luyện AI</p>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-gray-50 dark:bg-gray-900">
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-green-100 dark:bg-green-900/40 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </div>
                  <span className="text-gray-600 dark:text-gray-300 text-xs">Nguồn dữ liệu AI:</span>
                </div>
                <span className="font-bold text-gray-900 dark:text-white text-xs">Database (theo cửa hàng)</span>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 space-y-2">
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  AI tư vấn dựa trên dữ liệu sống của cửa hàng đang chọn:
                </p>
                <div className="flex flex-col gap-1.5">
                  <Link href="/dashboard/san-pham" className="text-xs text-blue-600 dark:text-blue-400 font-medium hover:underline">→ Quản lý danh mục sản phẩm</Link>
                  <Link href="/dashboard/cai-dat-cua-hang" className="text-xs text-blue-600 dark:text-blue-400 font-medium hover:underline">→ Thông tin, chính sách, khuyến mãi, FAQ</Link>
                </div>
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl p-4">
                <p className="text-xs text-blue-800 dark:text-blue-300 leading-relaxed">
                  💡 Muốn thêm FAQ / chính sách riêng cho AI? Vào{" "}
                  <Link href="/dashboard/cai-dat-cua-hang" className="font-semibold underline">Cài đặt cửa hàng</Link>{" "}
                  — nội dung nhập ở đó được AI dùng ngay khi tư vấn.
                </p>
              </div>
            </div>
          </div>

          {/* Col 3: Preview */}
          <div className="flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center justify-between">
              <span className="font-semibold text-gray-900 dark:text-white">Xem trước</span>
              <div className="flex items-center gap-2">
                <button onClick={copyEmbed}
                  className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-medium border transition-all ${copied ? "bg-green-600 text-white border-green-600" : "border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-blue-300 hover:text-blue-600 dark:hover:text-blue-400"}`}>
                  {copied ? "Đã copy!" : "Lấy mã nhúng"}
                </button>
                <button onClick={() => setMessages([{ role: "assistant", content: greeting }])}
                  className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 .49-4.78" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="flex-1 flex flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
              <div className="bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm">🤖</div>
                <div>
                  <p className="text-white font-semibold text-sm">{agentName}</p>
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
                    <p className="text-purple-200 text-[11px]">Trực tuyến</p>
                  </div>
                </div>
                <div className="ml-auto flex items-center gap-1.5">
                  <span className="text-[10px] bg-white/20 text-white px-2 py-0.5 rounded-full">
                    {LANGUAGE_OPTIONS.find((l) => l.value === language)?.flag} {LANGUAGE_OPTIONS.find((l) => l.value === language)?.label}
                  </span>
                  <span className="text-[10px] bg-white/20 text-white px-2 py-0.5 rounded-full">
                    {TONE_OPTIONS.find((t) => t.value === tone)?.icon} {TONE_OPTIONS.find((t) => t.value === tone)?.label}
                  </span>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    {msg.role === "assistant" && (
                      <div className="w-6 h-6 rounded-full bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center text-xs mr-1.5 mt-0.5 shrink-0">🤖</div>
                    )}
                    <div className={`max-w-[82%] px-3 py-2 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${msg.role === "user" ? "bg-blue-600 text-white rounded-tr-sm" : "bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 shadow-sm border border-gray-100 dark:border-gray-700 rounded-tl-sm"}`}>
                      {msg.content || (loading && msg.role === "assistant" && (
                        <span className="inline-flex gap-1 items-center">
                          <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
                          <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
                          <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
              <div className="p-3 bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700 flex items-center gap-2">
                <input ref={inputRef} type="text" value={input} onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                  placeholder="Nhập câu hỏi để thử..." disabled={loading}
                  className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full px-3.5 py-2 text-xs outline-none focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 transition-all disabled:opacity-50 text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500" />
                <button onClick={sendMessage} disabled={loading || !input.trim()}
                  className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>
                </button>
              </div>
              <div className="text-center py-1.5 bg-white dark:bg-gray-800 border-t border-gray-50 dark:border-gray-700">
                <p className="text-[10px] text-gray-400">Giải pháp AI tư vấn 24/7 bởi <span className="font-semibold text-blue-600">ChatAI</span></p>
              </div>
            </div>
          </div>
        </div>
      )}

      {topTab === "Nhúng" && (
        <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-8">
          <div className="max-w-2xl w-full bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-8">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Nhúng chatbot vào website</h2>
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">Copy đoạn mã này và dán vào trước thẻ <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded text-xs">&lt;/body&gt;</code></p>
            <div className="relative">
              <pre className="bg-gray-900 rounded-xl p-5 text-xs text-green-400 font-mono leading-6 overflow-x-auto">{embedCode}</pre>
              <button onClick={copyEmbed} className={`absolute top-3 right-3 text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${copied ? "bg-green-500 text-white" : "bg-gray-700 text-gray-300 hover:bg-gray-600"}`}>
                {copied ? "✓ Đã copy" : "Copy"}
              </button>
            </div>

            {widgetKey ? (
              <div className="mt-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4">
                <p className="text-xs text-green-800 dark:text-green-300 leading-relaxed">
                  ✅ Mã trên đã gắn sẵn <strong>khóa nhúng công khai</strong> (<code className="bg-green-100 dark:bg-green-900/40 px-1 rounded">chatai_pk_</code>) của cửa hàng này — copy là dùng được ngay.
                  Quản lý khóa tại trang{" "}
                  <Link href="/dashboard/api-keys" className="font-semibold underline hover:text-green-900 dark:hover:text-green-200">API Keys</Link>.
                </p>
              </div>
            ) : (
              <div className="mt-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
                <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                  ⏳ Đang tải khóa nhúng của cửa hàng... Nếu không hiện, sang trang{" "}
                  <Link href="/dashboard/api-keys" className="font-semibold underline hover:text-amber-900 dark:hover:text-amber-200">API Keys</Link>{" "}
                  để lấy mã nhúng.
                </p>
              </div>
            )}

            <div className="mt-6 grid grid-cols-3 gap-3">
              {["WordPress", "Shopify", "HTML thuần"].map((p) => (
                <div key={p} className="border border-gray-100 dark:border-gray-700 rounded-xl p-4 text-center">
                  <p className="font-semibold text-gray-900 dark:text-white text-sm mb-1">{p}</p>
                  <p className="text-gray-400 dark:text-gray-500 text-xs">Dán vào footer</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {topTab === "Thống số" && (
        <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900 p-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Thống kê hội thoại</h2>
          <p className="text-gray-500 dark:text-gray-400 text-xs mb-6">Số liệu thật của cửa hàng đang chọn</p>
          <div className="grid grid-cols-4 gap-4 mb-6">
            {[
              { label: "Tổng hội thoại", value: stats ? String(stats.total_conversations) : "—", icon: "💬" },
              { label: "Hội thoại tháng này", value: stats ? String(stats.conversations_month) : "—", icon: "📆" },
              { label: "Tin nhắn tháng này", value: stats ? String(stats.messages_month) : "—", icon: "📩" },
              { label: "Tỷ lệ đã xử lý", value: stats ? `${stats.resolution_rate}%` : "—", icon: "✅" },
            ].map((s) => (
              <div key={s.label} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-5">
                <p className="text-2xl mb-1">{s.icon}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{s.value}</p>
                <p className="text-gray-500 dark:text-gray-400 text-xs mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-gray-400">
            Xem báo cáo chi tiết hơn ở trang <Link href="/dashboard/bao-cao" className="text-blue-600 dark:text-blue-400 hover:underline">Báo cáo</Link>.
          </p>
        </div>
      )}

      {topTab === "Nâng cao" && (
        <div className="flex-1 flex items-center justify-center bg-gray-50 dark:bg-gray-900">
          <div className="text-center text-gray-400 dark:text-gray-500">
            <p className="text-4xl mb-3">⚙️</p>
            <p className="font-medium text-gray-600 dark:text-gray-400">Cài đặt nâng cao</p>
            <p className="text-sm mt-1">Webhook, API key, tích hợp bên thứ ba</p>
          </div>
        </div>
      )}
    </div>
  );
}

function PromptSection({ title, value, onChange, maxLen, placeholder }: {
  title: string; value: string;
  onChange: (v: string) => void; maxLen: number; placeholder: string;
}) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700 flex items-center gap-2">
        <span className="text-blue-500 font-bold text-sm">#</span>
        <span className="font-medium text-gray-900 dark:text-white text-xs">{title}</span>
      </div>
      <div className="p-3">
        <textarea rows={3} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={maxLen}
          className="w-full bg-transparent text-xs text-gray-700 dark:text-gray-200 resize-none focus:outline-none leading-relaxed placeholder-gray-400 dark:placeholder-gray-500" />
        <p className={`text-right text-[10px] mt-1 ${value.length > maxLen * 0.9 ? "text-orange-500" : "text-gray-400 dark:text-gray-500"}`}>{value.length}/{maxLen}</p>
      </div>
    </div>
  );
}

function CollapsibleSection({ title, optional, children }: { title: string; optional?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      <button onClick={() => setOpen((p) => !p)} className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-700/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-blue-500 font-bold text-sm">#</span>
          <span className="font-medium text-gray-900 dark:text-white text-xs">{title}</span>
          {optional && <span className="text-[10px] text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded">Tuỳ chọn</span>}
        </div>
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform ${open ? "rotate-180" : ""}`}>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open && <div className="p-3">{children}</div>}
    </div>
  );
}
