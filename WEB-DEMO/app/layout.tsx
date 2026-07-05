import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

// Key + nguồn widget lấy từ WEB-DEMO/.env (tiền tố NEXT_PUBLIC_ để client đọc được)
const WIDGET_SRC = process.env.NEXT_PUBLIC_CHATAI_WIDGET_SRC || "http://localhost:3001/widget.js";
const API_KEY = process.env.NEXT_PUBLIC_CHATAI_API_KEY || "";

export const metadata: Metadata = {
  title: "TechShop Vietnam — Điện tử chính hãng",
  description: "Website doanh nghiệp mô phỏng để test nhúng ChatAI",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>
        {children}

        {/* ====== MÃ NHÚNG CHATAI ======
            Thẻ <script> nhúng widget — key lấy từ WEB-DEMO/.env (NEXT_PUBLIC_CHATAI_API_KEY).
            Đây là nguồn DUY NHẤT; xoá thẻ này (hoặc bỏ key trong .env) thì chatbox biến mất. */}
        {API_KEY ? (
          <script src={WIDGET_SRC} data-key={API_KEY} async />
        ) : null}
      </body>
    </html>
  );
}
