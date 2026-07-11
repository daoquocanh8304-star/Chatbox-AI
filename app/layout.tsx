import type { Metadata } from "next";
import { ThemeProvider } from "@/FRONTEND/context/ThemeContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChatAI Platform - Chatbot AI cho doanh nghiệp",
  description: "Tích hợp AI tư vấn khách hàng 24/7 vào website chỉ trong 5 phút",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* Đặt theme trước khi paint để tránh nháy sáng→tối (mặc định dark) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme')||'dark';if(t==='dark')document.documentElement.classList.add('dark');}catch(e){document.documentElement.classList.add('dark');}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
