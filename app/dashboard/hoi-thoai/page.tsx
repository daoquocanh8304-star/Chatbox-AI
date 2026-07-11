"use client";

import { useState, useEffect, useCallback } from "react";
import { useShop } from "@/FRONTEND/context/ShopContext";
import { Badge, EmptyState, Ic } from "@/FRONTEND/components/ui/kit";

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

type Tone = "cyan" | "green" | "yellow" | "red" | "blue" | "neutral";
const STATUS_CONFIG: Record<string, { label: string; tone: Tone }> = {
  resolved: { label: "Đã giải quyết", tone: "green" },
  pending: { label: "Đang xử lý", tone: "yellow" },
  handoff: { label: "Chuyển nhân viên", tone: "red" },
};

const CHANNEL_ICONS: Record<string, string> = { website: "🌐", zalo: "💙", facebook: "📘" };

const IC = {
  search: (<><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>),
  check: <polyline points="20 6 9 17 4 12" />,
  send: (<><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></>),
  chat: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
};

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
    <div className="h-[calc(100vh-140px)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/10 dark:bg-white/[0.02] dark:shadow-none flex">
      {/* Inbox */}
      <div className="flex w-[320px] flex-shrink-0 flex-col border-r border-gray-100 dark:border-white/8">
        <div className="p-3">
          <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 transition focus-within:border-cyan-400/40 focus-within:ring-2 focus-within:ring-cyan-400/20 dark:border-white/10 dark:bg-white/[0.03]">
            <Ic d={IC.search} size={14} className="text-gray-400" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm khách hàng, nội dung..."
              className="flex-1 bg-transparent text-xs text-gray-700 outline-none placeholder-gray-400 dark:text-gray-200 dark:placeholder-gray-500" />
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto px-3 pb-2 no-scrollbar">
          {STATUS_TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-medium transition-all ${
                tab === t
                  ? "bg-gradient-to-r from-blue-500 to-cyan-400 text-white shadow-sm shadow-cyan-500/20"
                  : "text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
              }`}>
              {t}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto border-t border-gray-100 dark:border-white/8">
          {loading ? (
            <div className="space-y-2 p-3">
              {[0, 1, 2, 3].map((i) => <div key={i} className="shimmer-track h-16 rounded-xl bg-gray-100 dark:bg-white/[0.04]" />)}
            </div>
          ) : conversations.length === 0 ? (
            <EmptyState icon={<Ic d={IC.chat} size={24} />} title="Chưa có hội thoại nào" />
          ) : conversations.map((c) => {
            const active = selected === c.id;
            const s = STATUS_CONFIG[c.status] ?? STATUS_CONFIG.pending;
            return (
              <button key={c.id} onClick={() => setSelected(c.id)}
                className={`relative flex w-full items-start gap-3 border-b border-gray-50 px-4 py-3.5 text-left transition-colors dark:border-white/[0.06] ${
                  active ? "bg-cyan-50/60 dark:bg-cyan-400/[0.06]" : "hover:bg-gray-50 dark:hover:bg-white/[0.03]"
                }`}>
                {active && <span aria-hidden className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-gradient-to-b from-blue-400 to-cyan-300" />}
                <div className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 text-sm font-bold text-white shadow-sm shadow-cyan-500/20">
                  {c.customer_name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 flex items-center justify-between">
                    <span className="truncate text-xs font-medium text-gray-900 dark:text-white">{c.customer_name}</span>
                    <span className="ml-2 flex-shrink-0 text-[10px] text-gray-400 dark:text-gray-500">{relativeTime(c.updated_at)}</span>
                  </div>
                  <p className="truncate text-[11px] text-gray-500 dark:text-gray-400">{getLastMsg(c)}</p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span className="text-[10px]">{CHANNEL_ICONS[c.channel] ?? "🌐"}</span>
                    <Badge tone={s.tone}>{s.label}</Badge>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Detail */}
      <div className="flex flex-1 flex-col overflow-hidden bg-gray-50/50 dark:bg-transparent">
        {selectedConv ? (
          <>
            <div className="flex items-center justify-between border-b border-gray-100 bg-white/60 px-5 py-3.5 backdrop-blur dark:border-white/8 dark:bg-white/[0.02]">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 text-sm font-bold text-white shadow-sm shadow-cyan-500/20">
                  {selectedConv.customer_name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">{selectedConv.customer_name}</p>
                  <p className="text-[11px] text-gray-400 dark:text-gray-500">
                    {selectedConv.customer_phone ?? "Ẩn danh"} · ID: {selectedConv.id.slice(0, 8)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={(STATUS_CONFIG[selectedConv.status] ?? STATUS_CONFIG.pending).tone} className="px-2.5 py-1 text-[11px]">
                  {(STATUS_CONFIG[selectedConv.status] ?? STATUS_CONFIG.pending).label}
                </Badge>
                {selectedConv.status === "pending" && (
                  <button onClick={() => updateStatus(selectedConv.id, "resolved")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-600 transition hover:bg-emerald-100 active:scale-95 dark:bg-emerald-400/10 dark:text-emerald-300 dark:hover:bg-emerald-400/15">
                    <Ic d={IC.check} size={13} />
                    Đã giải quyết
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {selectedConv.messages.length === 0 ? (
                <div className="py-8 text-center text-sm text-gray-400">Chưa có tin nhắn trong hội thoại này</div>
              ) : selectedConv.messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  {msg.role === "assistant" && (
                    <div className={`mr-2 mt-1 grid h-7 w-7 flex-shrink-0 place-items-center rounded-full text-[10px] font-bold text-white ${msg.staff ? "bg-emerald-500" : "bg-gradient-to-br from-blue-500 to-cyan-400"}`}>
                      {msg.staff ? "NV" : "AI"}
                    </div>
                  )}
                  <div className={`max-w-sm whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "rounded-tr-sm bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-sm shadow-blue-500/20"
                      : msg.staff
                        ? "rounded-tl-sm border border-emerald-200 bg-emerald-50 text-gray-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-gray-100"
                        : "rounded-tl-sm border border-gray-100 bg-white text-gray-800 shadow-sm dark:border-white/10 dark:bg-white/[0.05] dark:text-gray-100"
                  }`}>
                    {msg.staff && <span className="mb-0.5 block text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">Nhân viên</span>}
                    {msg.content}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 border-t border-gray-100 bg-white/60 p-3 backdrop-blur dark:border-white/8 dark:bg-white/[0.02]">
              <input type="text" value={reply} onChange={(e) => setReply(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendReply(); } }}
                placeholder="Trả lời thủ công với vai trò nhân viên..." disabled={sending}
                className="flex-1 rounded-full border border-gray-200 bg-gray-100 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder-gray-400 focus:border-cyan-400/40 focus:bg-white focus:ring-2 focus:ring-cyan-400/20 disabled:opacity-60 dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-200 dark:focus:bg-white/[0.06]" />
              <button onClick={sendReply} disabled={sending || !reply.trim()}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 text-white shadow-lg shadow-cyan-500/25 transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40">
                <Ic d={IC.send} size={15} />
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState icon={<Ic d={IC.chat} size={26} />} title="Chọn một hội thoại để xem" desc="Danh sách hội thoại của cửa hàng nằm ở cột bên trái." />
          </div>
        )}
      </div>
    </div>
  );
}
