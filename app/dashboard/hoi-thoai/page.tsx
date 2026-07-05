"use client";

import { useState, useEffect, useCallback } from "react";
import { useShop } from "@/FRONTEND/context/ShopContext";

interface DBMessage {
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
  staff?: boolean; // true = nhân viên trả lời thủ công (phân biệt với AI)
}

interface Conversation {
  id: string;
  customer_name: string;
  customer_phone: string | null;
  channel: string;
  status: string;
  messages: DBMessage[];
  created_at: string;
  updated_at: string;
}

const STATUS_TABS = ["Tất cả", "Đang xử lý", "Đã giải quyết", "Chuyển nhân viên"] as const;

const STATUS_MAP: Record<string, string> = {
  "Đang xử lý": "pending",
  "Đã giải quyết": "resolved",
  "Chuyển nhân viên": "handoff",
};

const STATUS_CONFIG: Record<string, { label: string; cls: string }> = {
  resolved: { label: "Đã giải quyết", cls: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400" },
  pending: { label: "Đang xử lý", cls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400" },
  handoff: { label: "Chuyển nhân viên", cls: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400" },
};

const CHANNEL_ICONS: Record<string, string> = { website: "🌐", zalo: "💙", facebook: "📘" };

function relativeTime(dateStr: string) {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return "vừa xong";
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  return `${Math.floor(diff / 86400)} ngày trước`;
}

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
}

export default function HoiThoai() {
  const { selectedShopId } = useShop();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<typeof STATUS_TABS[number]>("Tất cả");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  const fetchConversations = useCallback(async () => {
    if (!selectedShopId) return;
    const token = getToken();
    const params = new URLSearchParams();
    params.set("shop", selectedShopId);
    const statusVal = STATUS_MAP[tab];
    if (statusVal) params.set("status", statusVal);
    if (search) params.set("search", search);

    const res = await fetch(`/api/conversations?${params}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const { conversations: data } = await res.json();
    setConversations(data ?? []);
    setLoading(false);
    if (!selected && data?.length) setSelected(data[0].id);
  }, [tab, search, selected, selectedShopId]);

  useEffect(() => {
    setLoading(true);
    fetchConversations();
  }, [tab, search, selectedShopId]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedConv = conversations.find((c) => c.id === selected);

  function getLastMsg(conv: Conversation) {
    const userMsgs = conv.messages.filter((m) => m.role === "user");
    return userMsgs.length ? userMsgs[userMsgs.length - 1].content : "Chưa có tin nhắn";
  }

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/conversations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
  }

  // Nhân viên trả lời thủ công → lưu vào hội thoại (đánh dấu staff để phân biệt AI)
  async function sendReply() {
    const text = reply.trim();
    if (!text || !selectedConv || sending) return;
    setSending(true);
    const newMessages: DBMessage[] = [
      ...selectedConv.messages,
      { role: "assistant", content: text, timestamp: new Date().toISOString(), staff: true },
    ];
    const res = await fetch(`/api/conversations/${selectedConv.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: newMessages, status: "handoff" }),
    });
    setSending(false);
    if (res.ok) {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === selectedConv.id
            ? { ...c, messages: newMessages, status: "handoff", updated_at: new Date().toISOString() }
            : c
        )
      );
      setReply("");
    }
  }

  return (
    <div className="h-[calc(100vh-72px)] flex overflow-hidden">
      {/* Sidebar */}
      <div className="w-[320px] flex-shrink-0 bg-white dark:bg-gray-800 border-r border-gray-100 dark:border-gray-700 flex flex-col">
        <div className="p-3 border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-700 rounded-lg px-3 py-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm khách hàng, nội dung..."
              className="flex-1 bg-transparent text-xs outline-none text-gray-700 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500" />
          </div>
        </div>

        <div className="flex border-b border-gray-100 dark:border-gray-700 overflow-x-auto">
          {STATUS_TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-3 py-2.5 text-[11px] font-medium whitespace-nowrap transition-colors border-b-2 ${tab === t ? "border-blue-600 text-blue-700 dark:text-blue-400" : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"}`}>
              {t}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center text-gray-400 text-xs">Đang tải...</div>
          ) : conversations.length === 0 ? (
            <div className="text-center py-12 text-gray-400 dark:text-gray-500">
              <p className="text-2xl mb-2">💬</p>
              <p className="text-sm">Chưa có hội thoại nào</p>
            </div>
          ) : conversations.map((c) => (
            <button key={c.id} onClick={() => setSelected(c.id)}
              className={`w-full px-4 py-3.5 flex items-start gap-3 text-left border-b border-gray-50 dark:border-gray-700 transition-colors ${selected === c.id ? "bg-blue-50 dark:bg-blue-900/20" : "hover:bg-gray-50 dark:hover:bg-gray-700/50"}`}>
              <div className="w-9 h-9 rounded-full bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center text-purple-700 dark:text-purple-300 font-bold text-sm flex-shrink-0">
                {c.customer_name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="font-medium text-gray-900 dark:text-white text-xs truncate">{c.customer_name}</span>
                  <span className="text-[10px] text-gray-400 dark:text-gray-500 flex-shrink-0 ml-2">{relativeTime(c.updated_at)}</span>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">{getLastMsg(c)}</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[10px]">{CHANNEL_ICONS[c.channel] ?? "🌐"}</span>
                  <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${(STATUS_CONFIG[c.status] ?? STATUS_CONFIG.pending).cls}`}>
                    {(STATUS_CONFIG[c.status] ?? STATUS_CONFIG.pending).label}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Detail */}
      <div className="flex-1 flex flex-col bg-gray-50 dark:bg-gray-900 overflow-hidden">
        {selectedConv ? (
          <>
            <div className="bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center text-purple-700 dark:text-purple-300 font-bold text-sm">
                  {selectedConv.customer_name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white text-sm">{selectedConv.customer_name}</p>
                  <p className="text-gray-400 dark:text-gray-500 text-[11px]">
                    {selectedConv.customer_phone ?? "Ẩn danh"} · ID: {selectedConv.id.slice(0, 8)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full ${(STATUS_CONFIG[selectedConv.status] ?? STATUS_CONFIG.pending).cls}`}>
                  {(STATUS_CONFIG[selectedConv.status] ?? STATUS_CONFIG.pending).label}
                </span>
                {selectedConv.status === "pending" && (
                  <button onClick={() => updateStatus(selectedConv.id, "resolved")}
                    className="text-xs border border-green-200 dark:border-green-700 text-green-600 dark:text-green-400 px-3 py-1.5 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors">
                    Đánh dấu đã giải quyết
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {selectedConv.messages.length === 0 ? (
                <div className="text-center text-gray-400 text-sm py-8">Chưa có tin nhắn trong hội thoại này</div>
              ) : selectedConv.messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  {msg.role === "assistant" && (
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold mr-2 mt-1 flex-shrink-0 ${msg.staff ? "bg-emerald-600" : "bg-blue-600"}`}>
                      {msg.staff ? "NV" : "AI"}
                    </div>
                  )}
                  <div className={`max-w-sm px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${msg.role === "user" ? "bg-blue-600 text-white rounded-tr-sm" : msg.staff ? "bg-emerald-50 dark:bg-emerald-900/20 text-gray-800 dark:text-gray-200 border border-emerald-100 dark:border-emerald-800 rounded-tl-sm" : "bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 shadow-sm border border-gray-100 dark:border-gray-700 rounded-tl-sm"}`}>
                    {msg.staff && <span className="block text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mb-0.5">Nhân viên</span>}
                    {msg.content}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700 p-3 flex items-center gap-2">
              <input type="text" value={reply} onChange={(e) => setReply(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendReply(); } }}
                placeholder="Trả lời thủ công với vai trò nhân viên..." disabled={sending}
                className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 transition-all text-gray-800 dark:text-gray-200 placeholder-gray-400 disabled:opacity-60" />
              <button onClick={sendReply} disabled={sending || !reply.trim()}
                className="w-9 h-9 bg-blue-600 rounded-full flex items-center justify-center text-white hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400 dark:text-gray-500">
            <div className="text-center">
              <p className="text-4xl mb-3">💬</p>
              <p className="text-sm">Chọn một hội thoại để xem</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
