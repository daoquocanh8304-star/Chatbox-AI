# KỊCH BẢN DEMO — ChatAI Platform (buổi bảo vệ chuyên đề)

> Tổng thời lượng: **~7 phút demo** + phần hỏi đáp.
> Chuẩn bị trước, đừng làm lúc demo: mục "Trước buổi bảo vệ" bên dưới.

---

## ✅ Trước buổi bảo vệ (checklist 10 phút, làm ở nhà)

- [ ] `npm run dev` (cổng 3001) và `npm run web-demo` (cổng 4000) chạy ổn
- [ ] Đăng nhập được tài khoản demo; cửa hàng **techshop** có sẵn sản phẩm + cài đặt
- [ ] `.env.local` đủ 4 biến (Supabase ×2, GROQ_API_KEY, JWT_SECRET); `WEB-DEMO/.env` có khóa `pk_` và `sk_`
- [ ] File `kho-hang-50-moi.json` đã tải sẵn vào Downloads (hoặc để mở sẵn link tải trên trang /quan-tri)
- [ ] Mở sẵn 4 tab trình duyệt theo thứ tự:
  1. `localhost:3001/dashboard` (đã đăng nhập, đang chọn techshop)
  2. `localhost:4000` (TechShop — website doanh nghiệp)
  3. `localhost:4000/quan-tri` (backend doanh nghiệp)
  4. Supabase Table Editor (tùy chọn — nếu muốn chỉ tận bảng dữ liệu)
- [ ] Kiểm tra hạn mức gói còn dư (Dashboard → Gói dịch vụ); nếu gần chạm thì nâng Pro trước
- [ ] Chat thử 1 câu với widget để chắc Groq hoạt động

---

## 🎬 PHẦN 1 — Mở bài: bài toán & mô hình (1 phút, tab Dashboard)

**Nói:** *"Doanh nghiệp nhỏ muốn có chatbot AI tư vấn trên website nhưng không có đội kỹ thuật.
ChatAI là nền tảng SaaS: doanh nghiệp đăng ký, nhập dữ liệu cửa hàng, dán 1 dòng mã vào website —
có ngay trợ lý AI bán hàng 24/7. Một tài khoản quản lý nhiều cửa hàng, mỗi cửa hàng là một chatbot
độc lập với dữ liệu tách riêng — đúng mô hình multi-tenant."*

**Làm:** lướt nhanh sidebar Dashboard: Sản phẩm (danh mục thật) → Cài đặt cửa hàng (chính sách, FAQ mà AI đọc) → Nhân viên AI (tính cách bot).

---

## 🎬 PHẦN 2 — Nhúng widget vào website ngoài (1 phút, tab API Keys → tab TechShop)

**Làm:**
1. Dashboard → **API Keys** → chỉ vào panel **"Mã nhúng vào website"**.
2. **Nói:** *"Đây là toàn bộ những gì doanh nghiệp cần dán vào website — một thẻ script kèm
   khóa công khai `pk_`. Khóa này lộ ra ngoài vô hại vì chỉ định danh cửa hàng, theo đúng
   mô hình tách khóa công khai/bí mật của Stripe."*
3. Chuyển tab **localhost:4000** — *"Đây là website của doanh nghiệp, chạy độc lập hoàn toàn,
   đã dán đoạn mã đó"* — chỉ bong bóng chat góc phải.

---

## 🎬 PHẦN 3 — ⭐ AI tư vấn và TỰ CHỐT ĐƠN (2 phút, tab TechShop — điểm nhấn chính)

**Làm — chat với widget theo mạch 4 câu:**

| # | Gõ vào widget | Điều sẽ xảy ra |
|---|---|---|
| 1 | `Mình cần tai nghe chống ồn tốt` | AI tư vấn kèm **mã sản phẩm** và giá thật từ DB |
| 2 | `Lấy cho mình 1 cái Sony WH-1000XM5 nhé` | AI hỏi **tên + số điện thoại** |
| 3 | `Mình là Nam, 0901234567` | AI tóm tắt đơn, hỏi xác nhận |
| 4 | `Xác nhận` | AI **tạo đơn thật** → trả về **mã đơn DH-xxxx** + tổng tiền |

**Nói trong lúc chờ:** *"AI không tự quyết định giá — nó chỉ gửi mã sản phẩm và số lượng,
server đọc giá thật từ database, kiểm tồn kho rồi mới tạo đơn. AI đề xuất, server quyết định."*

**Chốt hạ:** quay lại tab Dashboard:
- **Đơn hàng** → đơn mới xuất hiện, kênh `chatbot` ✅
- **Khách hàng** → hồ sơ "Nam" tự tạo, tag "Mới" ✅
- **Sản phẩm** → tồn kho tai nghe đã trừ 1 ✅

**Nói:** *"Chatbot không chỉ trả lời — nó bán được hàng và ghi sổ đầy đủ."*

---

## 🎬 PHẦN 4 — Người + AI cùng phục vụ (1 phút, 2 tab cạnh nhau)

**Làm:**
1. Dashboard → **Hội thoại** → mở đúng hội thoại vừa chat → gõ trả lời thủ công:
   `Dạ em là nhân viên TechShop, đơn của anh sẽ giao trong hôm nay ạ!`
2. Nhìn sang tab TechShop (widget vẫn mở): trong ~4 giây tin nhắn hiện với avatar **"NV" xanh lá**.

**Nói:** *"Khi AI xử lý chưa ổn, nhân viên nhảy vào tiếp quản — khách phân biệt được người
thật và bot. Widget đồng bộ near-realtime bằng polling, đủ cho nghiệp vụ hỗ trợ khách."*

---

## 🎬 PHẦN 5 — Nền tảng mở: đồng bộ kho qua API (1.5 phút, tab /quan-tri)

**Nói:** *"Doanh nghiệp lớn có sẵn phần mềm kho hàng nghìn sản phẩm — không ai nhập tay.
Đây là trang backend của TechShop, giữ khóa bí mật `sk_` ở phía server và gọi API v1 của nền tảng."*

**Làm:**
1. Trang `/quan-tri` → chỉ bảng **"Hội thoại kéo về CRM"** — *"chiều dữ liệu đi ra"*.
2. Upload file `kho-hang-50-moi.json` → **"Đồng bộ file kho →"** → hiện *"✅ Đã đồng bộ 50 sản phẩm"*.
3. Quay tab TechShop, hỏi widget: `có đồng hồ thông minh không?` → bot tư vấn **hàng vừa nhập**.

**Nói:** *"50 sản phẩm từ file của doanh nghiệp chảy qua API vào database nền tảng, và chatbot
biết ngay — một nguồn sự thật duy nhất. Danh mục hơn trăm sản phẩm không làm vỡ AI vì hệ thống
chỉ đưa tối đa 15 sản phẩm liên quan câu hỏi vào ngữ cảnh — kỹ thuật RAG."*

---

## 🎬 PHẦN 6 — Mô hình kinh doanh SaaS (30 giây, tab Dashboard)

**Làm:** Dashboard → **Gói dịch vụ** → chỉ thanh usage đang tăng sau các lần chat → bấm thử nâng Pro.

**Nói:** *"Mỗi lượt AI trả lời trừ vào hạn mức tháng của cửa hàng — Free 100 tin, Pro 5.000 tin.
Hết hạn mức bot lịch sự mời khách gọi hotline thay vì gọi AI. Đây là trụ cột doanh thu của SaaS;
thanh toán thật nằm ngoài phạm vi chuyên đề, kiến trúc đã chừa chỗ gắn VNPay/Stripe."*

---

## ❓ Câu hỏi hội đồng dễ gặp & ý trả lời

| Câu hỏi | Ý trả lời (chi tiết trong BAO-CAO.md mục 6) |
|---|---|
| Sao có 2 loại khóa pk/sk? | pk = công khai, chỉ định danh cửa hàng cho widget (FE khách). sk = bí mật, cho phần mềm doanh nghiệp gọi API (BE). Lộ pk vô hại; nếu dùng 1 khóa chung mà lộ là lộ cả quyền đọc/ghi. Mô hình Stripe. (§6.1, §6.9) |
| Dữ liệu shop này có lộ sang shop khác? | Mọi bảng gắn `shop_id`; mọi API kiểm `assertShopOwner` hoặc khóa đúng shop; RLS bật toàn bộ, anon key bị chặn sạch. (§6.2, §6.4, §6.6) |
| AI có thể tạo đơn sai giá không? | Không — AI chỉ gửi mã SP + số lượng; giá, tồn kho, tổng tiền do server tính từ DB. (§6.10) |
| Nhiều sản phẩm quá thì prompt có vỡ không? | RAG-lite chấm điểm khớp từ khóa (bỏ dấu TV), chỉ đưa ≤15 SP liên quan vào prompt. (§6.7) |
| Sao không dùng WebSocket cho realtime? | Polling 4s đủ độ trễ cho hỗ trợ khách, không cần hạ tầng giữ kết nối; nâng cấp Supabase Realtime là bước sau — trade-off có chủ đích. (§6.8) |
| Chống spam/đốt API thế nào? | Rate limit theo IP + theo shop cho chat/login/register/API v1; hạn mức gói chặn chi phí AI. (§6.5, §6.6) |
| Thanh toán đâu? | Mô phỏng có chủ đích (ngoài phạm vi); điểm gắn cổng thanh toán là bước cập nhật `users.plan`. (§6.5) |
| Triển khai thật cần gì? | Deploy Vercel + Supabase cloud; JWT_SECRET bắt buộc; rate limiter chuyển Redis nếu chạy nhiều instance. (§9) |

---

## 🧯 Phương án dự phòng khi demo trục trặc

- **Groq lỗi 429 (hết quota free):** đợi ~30 giây rồi gửi lại — widget tự hiện thông báo đợi. Nói luôn: *"đây là rate limit phía nhà cung cấp AI, hệ thống bắt và báo lỗi thân thiện."*
- **AI không chịu chốt đơn:** nhắc rõ hơn: `Tôi xác nhận đặt 1 tai nghe PK001, tên Nam, SĐT 0901234567` (đủ 3 thông tin trong 1 câu).
- **Widget không hiện trên TechShop:** kiểm tra `npm run dev` cổng 3001 còn chạy; F5 tab 4000.
- **Mất mạng:** toàn bộ chạy localhost trừ Supabase + Groq → chuẩn bị 4G dự phòng.
