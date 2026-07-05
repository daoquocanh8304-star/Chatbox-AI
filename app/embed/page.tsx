"use client";

import { useState, useRef, useEffect, useCallback } from "react";

interface Message {
  role: "user" | "assistant";
  content: string;
  /** true = nhân viên trả lời thủ công từ Dashboard (không phải AI) */
  staff?: boolean;
}

// Serialize để lưu vào DB: bỏ tin nhắn rỗng (placeholder đang stream), gắn timestamp
function serialize(messages: Message[]) {
  return messages
    .filter((m) => m.content.trim() !== "")
    .map((m) => ({
      role: m.role,
      content: m.content,
      ...(m.staff ? { staff: true } : {}),
      timestamp: new Date().toISOString(),
    }));
}

export default function EmbedWidget() {
  const [agentName, setAgentName] = useState("Trợ lý AI");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [ready, setReady] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const convIdRef = useRef<string | null>(null);
  const creatingRef = useRef<Promise<string | null> | null>(null);
  const apiKeyRef = useRef<string | null>(null);

  // Lấy key từ URL + nạp cấu hình widget (tên trợ lý + lời chào)
  useEffect(() => {
    const key = new URLSearchParams(window.location.search).get("key");
    apiKeyRef.current = key;
    fetch(`/api/widget/config${key ? `?key=${encodeURIComponent(key)}` : ""}`)
      .then((r) => r.json())
      .then((cfg) => {
        if (cfg.agent_name) setAgentName(cfg.agent_name);
        setMessages([{ role: "assistant", content: cfg.greeting || "Xin chào! Tôi có thể giúp gì cho bạn? 😊" }]);
      })
      .catch(() => {
        setMessages([{ role: "assistant", content: "Xin chào! Tôi có thể giúp gì cho bạn? 😊" }]);
      })
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (ready) setTimeout(() => inputRef.current?.focus(), 100);
  }, [ready]);

  // Tạo hội thoại 1 lần duy nhất rồi tái sử dụng id (chống tạo trùng khi gửi nhanh)
  const getConversationId = useCallback(
    async (initial: Message[]): Promise<string | null> => {
      if (convIdRef.current) return convIdRef.current;
      if (!creatingRef.current) {
        creatingRef.current = fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ apiKey: apiKeyRef.current, channel: "website", messages: serialize(initial) }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            convIdRef.current = d?.id ?? null;
            return convIdRef.current;
          })
          .catch(() => null);
      }
      return creatingRef.current;
    },
    []
  );

  const persist = useCallback(
    async (msgs: Message[]) => {
      const id = await getConversationId(msgs);
      if (!id) return;
      // Gửi kèm apiKey — server chỉ cho cập nhật hội thoại thuộc đúng cửa hàng của khóa
      await fetch(`/api/conversations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: serialize(msgs), apiKey: apiKeyRef.current }),
      }).catch(() => {});
    },
    [getConversationId]
  );

  // Đồng bộ isLoading vào ref để vòng polling đọc được giá trị mới nhất
  const loadingRef = useRef(false);
  useEffect(() => {
    loadingRef.current = isLoading;
  }, [isLoading]);

  // Polling nhận tin nhắn NHÂN VIÊN trả lời từ Dashboard (near-realtime, 4 giây/lần).
  // Chỉ chạy khi: đã có hội thoại + không đang stream AI + tab đang hiển thị.
  useEffect(() => {
    const timer = setInterval(async () => {
      const id = convIdRef.current;
      if (!id || loadingRef.current || document.visibilityState !== "visible") return;
      try {
        const key = apiKeyRef.current;
        const res = await fetch(`/api/conversations/${id}${key ? `?key=${encodeURIComponent(key)}` : ""}`);
        if (!res.ok) return;
        const data = await res.json();
        const serverMsgs = (data?.messages ?? []) as { role: string; content: string; staff?: boolean }[];
        setMessages((prev) => {
          const localCount = prev.filter((m) => m.content.trim() !== "").length;
          // Server có nhiều tin hơn local → nhân viên vừa trả lời → hiển thị bản server
          if (serverMsgs.length <= localCount) return prev;
          return serverMsgs.map((m) => ({
            role: m.role === "user" ? ("user" as const) : ("assistant" as const),
            content: m.content,
            staff: m.staff,
          }));
        });
      } catch {
        // mạng lỗi → thử lại ở nhịp sau
      }
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  async function sendMessage() {
    const text = input.trim();
    if (!text || isLoading) return;

    const userMessage: Message = { role: "user", content: text };
    const updatedMessages = [...messages, userMessage];
    setMessages([...updatedMessages, { role: "assistant", content: "" }]);
    setInput("");
    setIsLoading(true);

    // Lưu ngay tin của khách (để hội thoại xuất hiện ở dashboard kể cả khi khách đóng giữa chừng)
    persist(updatedMessages);

    let accumulated = "";
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedMessages, apiKey: apiKeyRef.current }),
      });
      if (!response.ok) throw new Error("Network error");

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split("\n")) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6);
          if (data === "[DONE]") break;
          try {
            const parsed = JSON.parse(data);
            if (parsed.text) {
              accumulated += parsed.text;
              setMessages((prev) => {
                const u = [...prev];
                u[u.length - 1] = { role: "assistant", content: accumulated };
                return u;
              });
            }
          } catch {
            // bỏ qua chunk hỏng
          }
        }
      }
    } catch {
      accumulated = "Xin lỗi, đã có lỗi xảy ra. Vui lòng thử lại.";
      setMessages((prev) => {
        const u = [...prev];
        u[u.length - 1] = { role: "assistant", content: accumulated };
        return u;
      });
    } finally {
      setIsLoading(false);
      // Lưu hội thoại đầy đủ (gồm câu trả lời của AI)
      persist([...updatedMessages, { role: "assistant", content: accumulated }]);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function closeWidget() {
    window.parent?.postMessage({ type: "chatai:close" }, "*");
  }

  return (
    <div className="w-full h-screen bg-white flex flex-col overflow-hidden font-sans">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-sm">AI</div>
          <div>
            <p className="text-white font-semibold text-sm">{agentName}</p>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-400 inline-block" />
              <p className="text-blue-100 text-xs">Trực tuyến</p>
            </div>
          </div>
        </div>
        <button onClick={closeWidget} className="text-white/80 hover:text-white transition-colors p-1" aria-label="Đóng chat">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            {msg.role === "assistant" && (
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold mr-2 mt-1 flex-shrink-0 ${msg.staff ? "bg-emerald-600" : "bg-blue-600"}`}
                title={msg.staff ? "Nhân viên hỗ trợ" : "Trợ lý AI"}
              >
                {msg.staff ? "NV" : "AI"}
              </div>
            )}
            <div className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${msg.role === "user" ? "bg-blue-600 text-white rounded-tr-sm" : "bg-white text-gray-800 shadow-sm border border-gray-100 rounded-tl-sm"}`}>
              {msg.content}
              {msg.role === "assistant" && msg.content === "" && isLoading && (
                <span className="inline-flex gap-1 items-center">
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
                </span>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick suggestions */}
      {messages.length === 1 && ready && (
        <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 flex flex-wrap gap-1.5 flex-shrink-0">
          {["Xem sản phẩm", "Bảng giá", "Chính sách đổi trả", "Liên hệ"].map((s) => (
            <button key={s} onClick={() => { setInput(s); setTimeout(() => inputRef.current?.focus(), 50); }}
              className="text-xs bg-white border border-blue-200 text-blue-600 px-2.5 py-1 rounded-full hover:bg-blue-50 transition-colors">
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="p-3 bg-white border-t border-gray-100 flex items-center gap-2 flex-shrink-0">
        <input ref={inputRef} type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown}
          placeholder="Nhập câu hỏi của bạn..." disabled={isLoading || !ready}
          className="flex-1 bg-gray-100 rounded-full px-4 py-2 text-sm outline-none focus:bg-gray-50 focus:ring-2 focus:ring-blue-200 transition-all disabled:opacity-50 text-gray-800 placeholder-gray-400"
        />
        <button onClick={sendMessage} disabled={isLoading || !input.trim()}
          className="w-9 h-9 bg-blue-600 rounded-full flex items-center justify-center text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex-shrink-0"
          aria-label="Gửi">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </button>
      </div>
    </div>
  );
}
