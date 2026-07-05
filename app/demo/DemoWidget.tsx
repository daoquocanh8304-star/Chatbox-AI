"use client";

import { useState, useEffect } from "react";

// API key của doanh nghiệp — đặt trong .env.local (hạ tầng cấu hình), KHÔNG phơi ra UI:
//   NEXT_PUBLIC_DEMO_API_KEY=chatai_sk_...
// Trên web thật, key này nằm trong thuộc tính data-key của thẻ <script> nhúng.
const DEMO_API_KEY = process.env.NEXT_PUBLIC_DEMO_API_KEY || "";

export default function DemoWidget() {
  const [open, setOpen] = useState(false);

  // Widget bên trong iframe yêu cầu đóng (nút X)
  useEffect(() => {
    function onMsg(e: MessageEvent) {
      if (e.data?.type === "chatai:close") setOpen(false);
    }
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  const iframeSrc = `/embed${DEMO_API_KEY ? `?key=${encodeURIComponent(DEMO_API_KEY)}` : ""}`;

  return (
    <>
      {/* Khung chat — nạp qua iframe /embed, đúng như thẻ <script> nhúng tạo ra trên web thật */}
      {open && (
        <iframe
          src={iframeSrc}
          title="Chat hỗ trợ AI"
          className="fixed bottom-[92px] right-6 w-[380px] h-[600px] max-h-[calc(100vh-120px)] max-w-[calc(100vw-48px)] rounded-2xl shadow-2xl border-0 z-50 bg-white"
        />
      )}

      {/* Bong bóng chat */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-blue-600 to-blue-700 shadow-lg flex items-center justify-center text-white hover:scale-110 transition-transform active:scale-95"
        aria-label={open ? "Đóng chat" : "Mở chat hỗ trợ"}
      >
        {open ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
        )}
      </button>
    </>
  );
}
