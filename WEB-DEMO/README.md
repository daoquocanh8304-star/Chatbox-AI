# WEB-DEMO — Website doanh nghiệp test (Next.js)

Một **Next.js app độc lập** đóng vai website của khách hàng doanh nghiệp, dùng để test
việc nhúng chatbot **y như thật**: chạy ở cổng riêng (4000), nhúng widget từ app ChatAI
(cổng 3001) qua một thẻ `<script>` — đúng cơ chế cross-origin thực tế.

App này dùng chung `node_modules` ở thư mục gốc (không cần cài riêng).

## Cách chạy

Cần **2 tiến trình** chạy song song (2 cửa sổ terminal):

**1. App ChatAI (nền tảng):**
```bash
npm run dev
```
→ http://localhost:3001 (dashboard, API, widget.js, /embed)

**2. Website doanh nghiệp test (folder này):**
```bash
npm run web-demo
```
→ http://localhost:4000

## Gắn / đổi API key

Key đặt trong **`WEB-DEMO/.env`** (đọc bởi `app/layout.tsx`):

```bash
NEXT_PUBLIC_CHATAI_API_KEY=chatai_sk_...
```

- Lấy key ở **Dashboard → API Keys → bảng "Mã nhúng"**, dán phần `data-key` vào `.env`.
- **Sửa `.env` xong phải khởi động lại `npm run web-demo`** (Next chỉ đọc env lúc khởi động).
- Bỏ trống key → không render thẻ `<script>` → **không có chatbox** (đúng như web chưa nhúng).
- `data-key` là *publishable key* — vốn nằm công khai trong HTML trên mọi web thật.

Thẻ `<script>` nhúng nằm ở cuối `<body>` trong `app/layout.tsx`, lấy giá trị key từ `.env`. Đây là **nguồn duy nhất** — xoá thẻ đó (hoặc bỏ key) thì chatbox biến mất.

## Cấu trúc

```
WEB-DEMO/
├── app/
│   ├── layout.tsx    → <html><body> + thẻ <script> nhúng ChatAI
│   ├── page.tsx      → trang storefront TechShop (mô phỏng)
│   └── globals.css   → style của storefront
└── tsconfig.json     → cấu hình TS riêng (tách khỏi app chính)
```

## Cơ chế

```
localhost:4000 (Next app — web doanh nghiệp)   localhost:3001 (app ChatAI)
 └─ <script src=3001/widget.js data-key>  ──►  widget.js tạo bong bóng + iframe
       iframe src = 3001/embed?key=...     ──►  /embed (chat, lưu hội thoại)
                                                 ├─ /api/chat          (AI trả lời)
                                                 └─ /api/conversations (lưu Supabase)
```
