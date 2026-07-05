# ChatAI Platform — Chuyên đề tốt nghiệp

> Nền tảng SaaS đa doanh nghiệp cho phép nhúng chatbot AI tư vấn bán hàng vào website.
> Chatbot đọc dữ liệu sống của từng cửa hàng (sản phẩm, chính sách, FAQ), tư vấn khách,
> **tự chốt đơn hàng** qua function calling, và lưu toàn bộ hội thoại về Dashboard quản trị.

📄 **Tài liệu chi tiết về kiến trúc, quyết định thiết kế và tính năng: [BAO-CAO.md](BAO-CAO.md)**
🎬 **Kịch bản demo khi bảo vệ: [KICH-BAN-DEMO.md](KICH-BAN-DEMO.md)**

## Công nghệ

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Supabase (PostgreSQL) · Groq (llama-3.3-70b) · JWT + bcrypt

## Cấu trúc

```
app/          # Lớp định tuyến Next.js (trang + API routes)
FRONTEND/     # Module giao diện tái sử dụng (components, context, hooks)
BACKEND/      # Module nghiệp vụ (services, lib, db/schema.sql)
WEB-DEMO/     # Website doanh nghiệp mô phỏng (TechShop) — test nhúng widget + API v1
public/widget.js  # Script nhúng chatbot (JS thuần, chạy trên web khách)
```

## Cài đặt & chạy

```bash
# 1. Cài thư viện
npm install

# 2. Tạo file .env.local ở gốc dự án:
#    NEXT_PUBLIC_SUPABASE_URL=...
#    SUPABASE_SERVICE_ROLE_KEY=...
#    GROQ_API_KEY=...
#    JWT_SECRET=<chuỗi ngẫu nhiên dài>

# 3. Chạy BACKEND/db/schema.sql trong Supabase SQL Editor
#    (file idempotent — chạy lại an toàn khi schema thay đổi)

# 4. Chạy nền tảng ChatAI
npm run dev        # → http://localhost:3001

# 5. (tùy chọn) Chạy website doanh nghiệp mô phỏng
#    Tạo WEB-DEMO/.env với NEXT_PUBLIC_CHATAI_API_KEY=chatai_pk_... (lấy ở Dashboard → API Keys)
#    và CHATAI_SECRET_KEY=chatai_sk_... (cho trang /quan-tri)
npm run web-demo   # → http://localhost:4000
```

Đăng ký tài khoản lần đầu → hệ thống tự tạo cửa hàng mặc định kèm dữ liệu mẫu.

## Tính năng chính

| Nhóm | Nội dung |
|---|---|
| Multi-tenant | Một tài khoản → nhiều cửa hàng; mỗi cửa hàng = 1 chatbot độc lập (dữ liệu, khóa, hội thoại riêng) |
| Khóa pk/sk | Khóa nhúng công khai `chatai_pk_` + khóa bí mật `chatai_sk_` (mô hình Stripe) |
| AI tư vấn | Đọc kiến thức sống từ DB theo cửa hàng, RAG-lite lọc sản phẩm liên quan, stream SSE |
| AI chốt đơn | Function calling `create_order`: tạo đơn thật + hồ sơ khách + trừ kho (giá do server tính) |
| Gói dịch vụ | Free/Pro + đếm usage tin nhắn AI theo tháng, chặn khi vượt hạn mức |
| Người + AI | Nhân viên trả lời thủ công từ Dashboard, widget nhận tin trong ~4 giây (polling) |
| API v1 | Server-to-server bằng `sk_`: đồng bộ sản phẩm, xuất hội thoại (demo tại WEB-DEMO `/quan-tri`) |
| Bảo mật | JWT, RLS, rate limit, escape filter, kiểm tra quyền sở hữu cửa hàng ở mọi API |
