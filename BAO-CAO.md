# BÁO CÁO XÂY DỰNG DỰ ÁN — ChatAI Platform

> Nền tảng SaaS cho phép doanh nghiệp nhúng chatbot AI tư vấn bán hàng vào website của mình. Hội thoại được lưu về hệ thống; doanh nghiệp quản lý sản phẩm, cấu hình AI và xem hội thoại qua Dashboard. Một tài khoản quản lý được nhiều cửa hàng, mỗi cửa hàng là một chatbot độc lập.

---

## 1. Tổng quan dự án

**ChatAI Platform** là một nền tảng **SaaS đa doanh nghiệp (multi-tenant)** gồm 3 thành phần:

1. **Dashboard quản trị** — nơi doanh nghiệp đăng nhập, tạo cửa hàng, nhập sản phẩm/chính sách, cấu hình AI, lấy mã nhúng, và xem hội thoại/đơn hàng/khách hàng.
2. **Widget nhúng** — đoạn mã JavaScript doanh nghiệp dán vào website của họ để hiện bong bóng chat AI.
3. **Web demo doanh nghiệp** — website bán hàng mô phỏng (TechShop) chạy độc lập, dùng để kiểm thử việc nhúng widget từ một website bên ngoài.

Mô hình nghiệp vụ tham chiếu: **Sale AI (sale.ai.vn)** của Mắt Bão.

---

## 2. Công nghệ sử dụng

| Thành phần | Công nghệ | Ghi chú |
|---|---|---|
| Framework | **Next.js 16.2.6** (App Router, Turbopack) | Full-stack: vừa render giao diện vừa cung cấp API |
| Ngôn ngữ | **TypeScript 5** | Toàn bộ mã nguồn dùng kiểu tĩnh |
| Giao diện | **React 19** + **Tailwind CSS v4** | Component hoá, responsive, hỗ trợ dark mode |
| Cơ sở dữ liệu | **Supabase (PostgreSQL)** | Truy cập qua `@supabase/supabase-js` |
| Mô hình AI | **Groq SDK** — `llama-3.3-70b-versatile` | Trả lời dạng streaming (SSE) |
| Xác thực | **JWT** (thư viện `jose`) + **bcryptjs** | Mã hoá mật khẩu, token đăng nhập |

---

## 3. Kiến trúc thư mục

Dự án tách rõ **lớp định tuyến** và **các module tái sử dụng** theo nguyên tắc *separation of concerns*:

```
Chatbox-AI/
├── app/                  # Lớp ĐỊNH TUYẾN (Next.js bắt buộc đặt ở đây)
│   ├── (các trang).tsx   #   - Trang giao diện: page.tsx
│   └── api/*/route.ts    #   - Endpoint backend: route.ts
│
├── FRONTEND/             # Module GIAO DIỆN tái sử dụng (import bởi các page)
│   ├── components/       #   - Component UI (layout, dashboard, ui...)
│   ├── context/          #   - React Context (ShopContext, ThemeContext...)
│   ├── hooks/            #   - Custom hooks
│   └── icons/            #   - Bộ icon SVG
│
├── BACKEND/              # Module XỬ LÝ & DỮ LIỆU (import bởi các route)
│   ├── db/schema.sql     #   - Định nghĩa bảng CSDL
│   ├── lib/              #   - Kết nối Supabase, dữ liệu seed
│   └── services/         #   - Nghiệp vụ: auth, chat, shops, api-keys...
│
├── WEB-DEMO/             # Website doanh nghiệp độc lập (cổng 4000)
└── public/widget.js      # Script nhúng (JS thuần, chạy trên web khách)
```

**Vì sao trang và API nằm trong `app/`?** Next.js App Router chỉ nhận file trong `app/` làm route. `page.tsx` (trang) và `api/route.ts` (endpoint) bắt buộc ở đây; phần logic nặng được tách sang `FRONTEND/` và `BACKEND/` để tái sử dụng. Đây là mô hình chuẩn của Next.js.

---

## 4. Kiến trúc hệ thống & luồng dữ liệu

### 4.1. Luồng nhúng & hội thoại (cốt lõi)

```
Website doanh nghiệp (bất kỳ)          App ChatAI (cổng 3001)
───────────────────────────           ──────────────────────
<script widget.js data-key=pk_> 
        │  tạo bong bóng + iframe
        ▼
   iframe → /embed?key=pk_...  ─────►  Nhận diện cửa hàng qua khóa
        │                              (resolveApiKey → shop_id)
        │  khách gõ tin nhắn
        ▼
   POST /api/chat  ────────────────►  1. Đọc cấu hình AI của cửa hàng
                                       2. Đọc kiến thức (SP, chính sách...) từ DB
                                       3. Gọi Groq → stream câu trả lời
                                       4. Lưu hội thoại vào Supabase (theo shop_id)
        ▼
   Câu trả lời hiển thị cho khách
        ▼
   Doanh nghiệp xem lại ở Dashboard → Hội thoại
```

### 4.2. Nguồn dữ liệu AI dùng để trả lời

AI đọc **100% dữ liệu sống từ database**, tách riêng theo từng cửa hàng (`shop_id`):

- **Sản phẩm** — bảng `products` (giá, tồn kho, khuyến mãi, bảo hành).
- **Thông tin & chính sách & khuyến mãi & FAQ** — bảng `shop_settings`.

> **Quan trọng:** doanh nghiệp tự nhập dữ liệu của họ vào nền tảng qua Dashboard; AI đọc lại từ đó. Đây là mô hình SaaS chuẩn (giống Sale AI, Intercom): dữ liệu doanh nghiệp được *host trên nền tảng*, không phải nền tảng đi truy cập database riêng của doanh nghiệp.

---

## 5. Cơ sở dữ liệu

| Bảng | Vai trò | Tách theo cửa hàng |
|---|---|---|
| `shops` | Danh sách cửa hàng của mỗi tài khoản | (gốc) |
| `shop_settings` | Thông tin, chính sách, khuyến mãi, FAQ (AI đọc) | ✅ `shop_id` |
| `products` | Danh mục sản phẩm (AI đọc) | ✅ `shop_id` |
| `ai_config` | Cấu hình AI: tên, ngôn ngữ, giọng điệu | ✅ `shop_id` |
| `api_keys` | Khóa công khai (`pk_`) + khóa bí mật (`sk_`) | ✅ `shop_id` |
| `conversations` | Hội thoại khách chat qua widget | ✅ `shop_id` |
| `customers` | Khách hàng | ✅ `shop_id` |
| `orders` | Đơn hàng | ✅ `shop_id` |
| `ai_usage` | Bộ đếm tin nhắn AI theo tháng (áp hạn mức gói) | ✅ `shop_id` |

Ngoài ra bảng `users` có cột `plan` (`free`/`pro`) — gói dịch vụ gắn với tài khoản; và các cột hồ sơ liên hệ `company`, `phone`, `address`, `avatar` (ảnh đại diện lưu dạng data-URL JPEG 256×256 đã crop phía client, ~30–50KB) phục vụ trang **Hồ sơ**.

Toàn bộ định nghĩa nằm ở `BACKEND/db/schema.sql`, chạy một lần trong Supabase SQL Editor.

---

## 6. Các quyết định thiết kế nổi bật (điểm cộng)

Đây là những chọn lựa theo **chuẩn thực tế/công nghiệp**, kèm lý do:

### 6.1. Tách khóa công khai (`pk_`) và khóa bí mật (`sk_`) — mô hình Stripe
- **Khóa nhúng công khai** `chatai_pk_...`: tự sinh, mỗi cửa hàng một khóa, an toàn để lộ trong HTML. Chỉ dùng để *nhận diện* cửa hàng cho widget.
- **Khóa API bí mật** `chatai_sk_...`: doanh nghiệp tự tạo, dùng gọi API server-to-server.
- **Lý do:** lộ khóa nhúng ≠ lộ quyền tài khoản. Đây là cách Stripe (`pk_`/`sk_`) và các nền tảng lớn làm.

### 6.2. Kiến trúc đa cửa hàng (multi-tenant)
- Một tài khoản quản lý nhiều cửa hàng; mỗi cửa hàng = một chatbot riêng = khóa nhúng riêng + cấu hình AI riêng + kho dữ liệu riêng + hộp hội thoại riêng.
- Mọi bảng nghiệp vụ gắn `shop_id`; mọi API kiểm tra quyền sở hữu cửa hàng (`assertShopOwner`) trước khi trả dữ liệu.
- **Lý do:** đúng bản chất SaaS phục vụ nhiều khách hàng trên cùng một hệ thống.

### 6.3. AI đọc dữ liệu sống từ DB, không dùng file tĩnh
- Ban đầu AI đọc từ một file JSON cứng (`store-data.json`) — sai thực tế vì khi doanh nghiệp sửa sản phẩm, bot vẫn trả lời theo dữ liệu cũ.
- Đã chuyển toàn bộ kiến thức AI sang database, đọc theo cửa hàng. File JSON giờ chỉ còn vai trò *dữ liệu mẫu để khởi tạo*.
- **Lý do:** một nguồn sự thật duy nhất giữa Dashboard và AI; dữ liệu luôn đồng bộ.

### 6.4. Bảo mật theo mô hình "Backend làm người gác cổng" + RLS
- Mọi truy cập database đi qua API route bằng **service-role key**; phía client không truy cập thẳng Supabase.
- Bật **Row Level Security (RLS)** trên mọi bảng và **không tạo policy** → khóa anon/public bị chặn sạch, ứng dụng vẫn chạy bình thường.
- **Lý do:** giảm bề mặt tấn công, tập trung kiểm soát quyền tại backend.

### 6.5. Gói dịch vụ + hạn mức sử dụng (hoàn thiện mô hình SaaS)
- Mỗi tài khoản có **gói dịch vụ** (`users.plan`): Free (100 tin nhắn AI/cửa hàng/tháng) hoặc Pro (5.000 tin/tháng). Bộ đếm nằm ở bảng `ai_usage` (khóa `shop_id + 'YYYY-MM'`).
- `/api/chat` kiểm tra hạn mức **trước khi gọi AI**; hết hạn mức thì widget lịch sự mời khách liên hệ trực tiếp. Preview của chủ shop trong Dashboard **không** trừ hạn mức.
- Trang **Gói dịch vụ** trong Dashboard hiển thị thanh usage theo tháng + nâng/hạ gói (mô phỏng — thanh toán thật nằm ngoài phạm vi chuyên đề, kiến trúc đã chừa sẵn chỗ gắn VNPay/Stripe).
- **Lý do:** SaaS đúng nghĩa là *phần mềm bán theo gói có giới hạn tài nguyên*; đây là mảnh ghép biến hệ thống thành mô hình kinh doanh hoàn chỉnh, đồng thời khống chế chi phí gọi AI.

### 6.6. Kiểm soát truy cập & chống lạm dụng (hardening)
Các lỗ hổng phát hiện khi rà soát và cách xử lý:
- **Cập nhật hội thoại phải có danh tính**: `PATCH/GET /api/conversations/[id]` yêu cầu JWT (chủ shop) hoặc `apiKey` trỏ đúng cửa hàng của hội thoại — trước đây endpoint này mở hoàn toàn.
- **`/api/chat` bắt buộc định danh cửa hàng**: qua khóa nhúng (widget) hoặc JWT + quyền sở hữu shop (preview). Bỏ fallback "lấy cấu hình đầu tiên trong DB" vốn rò rỉ dữ liệu tenant khác.
- **Rate limiting in-memory**: chat 30 lượt/shop/phút + 15 lượt/IP/phút; login 10 lượt/IP/phút; đăng ký 5 lượt/IP/phút — chống brute-force và spam đốt token AI.
- **JWT_SECRET bắt buộc ở production** (không còn secret mặc định hardcode); **escape chuỗi tìm kiếm** trước khi nối vào filter PostgREST (chống filter injection); luồng widget chỉ chấp nhận khóa công khai `pk_`.
- **Chặn truy cập trang cần đăng nhập ngay từ server** (`proxy.ts` — tên mới của middleware trong Next.js 16): gõ thẳng `/dashboard` hay `/chon-cua-hang` khi chưa đăng nhập sẽ bị xác minh JWT trong cookie httpOnly và chuyển về trang chủ kèm mở sẵn modal đăng nhập — trước đây giao diện dashboard vẫn render (dữ liệu trống vì API trả 401) gây sai luồng. Luồng chuẩn hoá: **website → đăng nhập → chọn cửa hàng → dashboard**; hai nút đăng xuất (dashboard và trang chọn cửa hàng) cũng được đồng bộ về cùng một quy trình: gọi API xoá cookie phiên → xoá token phía client → về trang chủ.

### 6.7. RAG-lite — chọn lọc kiến thức trước khi hỏi AI
- Thay vì nhồi **toàn bộ** danh mục sản phẩm vào system prompt, hệ thống chấm điểm sản phẩm theo mức khớp từ khóa (đã chuẩn hoá bỏ dấu tiếng Việt) với câu hỏi mới nhất của khách, chỉ đưa tối đa 15 sản phẩm liên quan nhất vào prompt.
- **Lý do:** danh mục lớn sẽ vượt giới hạn token của mô hình và tăng chi phí mỗi lượt chat; đây là dạng đơn giản của kỹ thuật RAG (retrieval-augmented generation) trong công nghiệp.

### 6.8. Nhân viên cùng phục vụ với AI (near-realtime)
- Nhân viên trả lời thủ công từ Dashboard; widget **polling 4 giây/lần** (chỉ khi tab hiển thị và không đang stream AI) để nhận tin nhắn mới. Tin nhắn nhân viên hiển thị avatar "NV" xanh lá, phân biệt với AI.
- **Lý do chọn polling thay vì WebSocket:** đơn giản, không cần hạ tầng giữ kết nối, độ trễ vài giây chấp nhận được cho hỗ trợ khách; nâng cấp lên Supabase Realtime là bước phát triển sau.

### 6.9. API v1 mở cho tích hợp server-to-server (khóa `sk_` có việc làm thật)
- Bộ endpoint công khai xác thực bằng khóa bí mật (`Authorization: Bearer chatai_sk_...`):
  - `GET /api/v1/products` — đọc danh mục sản phẩm của cửa hàng gắn với khóa.
  - `POST /api/v1/products` — **đồng bộ catalog** (upsert theo `id`, tối đa 100 SP/lần): phần mềm quản kho của doanh nghiệp đẩy sản phẩm sang định kỳ, khỏi nhập tay.
  - `GET /api/v1/conversations` — **xuất hội thoại** về CRM riêng của doanh nghiệp.
- Mọi endpoint chỉ đọc/ghi dữ liệu của đúng cửa hàng gắn với khóa (ép `shop_id`), từ chối khóa `pk_`, rate limit 60 req/phút. Trang API Keys có sẵn ví dụ `curl`.
- **Lý do:** hoàn thiện mô hình pk/sk — trước đây khóa bí mật tồn tại nhưng chưa có API nào dùng nó; nay nền tảng là "nền tảng mở" đúng nghĩa (như Stripe/Intercom cho tích chập backend).
- **Demo tích hợp thật — trang "Quản trị TechShop" (`WEB-DEMO /quan-tri`):** mô phỏng backend doanh nghiệp tích hợp API v1, chạy hoàn toàn server-side (khóa `sk_` nằm trong `.env` server của WEB-DEMO, **không** tiền tố `NEXT_PUBLIC_` → không bao giờ lộ ra trình duyệt — đối lập trực quan với khóa `pk_` nằm công khai trong HTML):
  - **Đồng bộ kho từ file**: upload file JSON/CSV (kho hàng xuất từ Excel/phần mềm kho) → backend TechShop tự chia lô 100 SP/lần và POST sang ChatAI. Có sẵn 2 file mẫu: kho 100 SP (`KHO-001..100`) và đợt nhập mới 50 SP (`KHO-101..150`) — đồng bộ lặp lại không tạo trùng nhờ upsert theo mã.
  - **Luồng Excel thực tế**: doanh nghiệp lưu kho bằng Excel → Save As **CSV UTF-8** (chọn ở ô "Save as type", phải là bản có UTF-8 để không vỡ dấu tiếng Việt) → upload. Parser CSV chịu được 2 đặc thù của Excel: ký tự ẩn BOM đầu file và dấu phân tách `;` (Excel bản tiếng Việt). Word không dùng được — văn bản tự do không phải dữ liệu bảng (nguyên tắc: dữ liệu sản phẩm sống trong bảng/DB).
  - **Kéo hội thoại về "CRM"**: bảng 10 hội thoại mới nhất đổ về màn hình doanh nghiệp qua `GET /api/v1/conversations` — minh họa chiều dữ liệu ngược lại.
  - **Nguyên tắc tích hợp** (câu chốt cho hội đồng): nền tảng không xâm nhập hệ thống doanh nghiệp; doanh nghiệp chủ động **đẩy** dữ liệu sang và **kéo** dữ liệu về qua API bằng khóa bí mật. Khuôn JSON của API chỉ bắt buộc 4 trường (`id, name, category, price`); dev doanh nghiệp không gõ tay JSON mà code của họ map cột dữ liệu có sẵn sang khuôn này — đúng cách mọi API công nghiệp (Stripe, Shopee...) vận hành.
  - **Phân vai 3 kênh truy cập**: `pk_` phục vụ *khách* của doanh nghiệp (widget), Dashboard phục vụ *chủ* doanh nghiệp (con người), `sk_` phục vụ *phần mềm* của doanh nghiệp (máy-nói-với-máy). Shop nhỏ chỉ cần Dashboard + `pk_`; `sk_` dành cho doanh nghiệp đã có hệ thống riêng (kho nghìn SP, CRM) — và không thể thay bằng `pk_` vì khóa công khai mà có quyền đọc/ghi thì mọi người lạ đều đọc được hội thoại/sửa được catalog.

### 6.10. AI tự chốt đơn hàng qua function calling (điểm nhấn)
- Khai báo công cụ `create_order` cho mô hình (Groq tool-use). Khi khách xác nhận mua và cung cấp đủ tên + SĐT, AI gọi hàm với **mã sản phẩm + số lượng**; server:
  1. Đọc giá THẬT từ DB (không tin số liệu AI sinh ra), kiểm tồn kho;
  2. Tạo đơn (`orders`, kênh `chatbot`, mã đơn `DH-xxxx`), trừ tồn kho;
  3. Tạo/cập nhật hồ sơ khách hàng theo SĐT (`customers`: tổng đơn, tổng chi);
  4. Trả kết quả cho AI viết câu xác nhận kèm mã đơn — tất cả trong một luồng streaming.
- **Chốt chặn xác nhận 2 bước phía server (không tin mỗi prompt):** vì mô hình đôi khi gọi hàm quá sớm, server tách phần *định giá* (`quoteOrderFromChat`) khỏi phần *ghi đơn* (`createOrderFromChat`). Khi AI gọi `create_order`, đơn CHỈ được ghi khi **cả hai** đúng: (a) AI đã tóm tắt đơn & hỏi xác nhận ở một lượt trước, và (b) tin nhắn mới nhất của khách là câu **đồng ý** gọn. Chưa đủ → server trả `needs_confirmation` (đã đủ tên/SĐT, chờ khách đồng ý) hoặc `needs_customer_info` (khách mới bày tỏ muốn mua → hướng AI hỏi ý định lên đơn trước rồi mới xin tên/SĐT), kèm bản tóm tắt tổng tiền tính từ DB để AI hỏi lại — **KHÔNG ghi đơn**.
- **Trình tự chốt đơn bắt buộc, mỗi lượt hỏi một việc:** (1) hỏi khách có muốn lên đơn → (2) xin tên rồi SĐT → (3) tóm tắt đơn + tổng tiền + hỏi xác nhận → (4) khách đồng ý mới tạo. Text lượt đầu được đệm lại (buffer) để tránh AI "tự hỏi một tràng rồi tự trả lời" (nhân đôi câu trả lời).
- **An toàn kỹ thuật:** server kiểm tra lại (SĐT hợp lệ, mã SP tồn tại, đủ kho, chặn số lượng bất thường); giá/tổng tiền luôn tính từ DB, không tin số mô hình sinh ra — **AI đề xuất, server quyết định**.
- **Lý do:** chatbot không chỉ *tư vấn* mà *tạo ra giao dịch* — khép kín chu trình bán hàng ngay trong hội thoại, là khác biệt lớn so với chatbot hỏi-đáp thông thường.

### 6.11. Giao diện quản trị & biểu đồ tự dựng theo chuẩn thực tế
- **Biểu đồ dashboard/báo cáo vẽ SVG thủ công** (không dùng thư viện nặng): đường xu hướng nội suy *monotone cubic* để không "vọt" xuống dưới 0 ở các đỉnh nhọn, dùng **một trục Y chung** (không dual-axis) kèm nhãn giá trị, cột "tin nhắn" làm nền ngữ cảnh + đường "hội thoại" là chính, hover **crosshair + tooltip** số liệu chính xác; biểu đồ theo giờ tô đậm giờ cao điểm; vòng tỷ lệ chốt đơn. Mọi chuyển động tôn trọng `prefers-reduced-motion`.
- **Dropdown chống bị che bằng React Portal:** các menu (chọn cửa hàng, đổi trạng thái đơn, nâng loại khách...) render ra `document.body` với định vị `fixed` tính từ nút và **tự lật lên/xuống** — không bị khung bảng hay thẻ cha (vốn tạo *stacking context* do transform) cắt mất.
- **Hệ thiết kế thống nhất** dark-first, tông xanh dương→cyan cùng ngôn ngữ với trang landing; trang *Chọn cửa hàng* căn giữa lưới, **tối đa 5 cửa hàng/hàng** rồi tự xuống hàng và vẫn căn giữa.
- **Lý do:** giao diện quản trị chỉn chu, đọc số liệu rõ ràng và không lỗi che khuất là yêu cầu thực tế của một sản phẩm SaaS — thể hiện sự đầu tư cho trải nghiệm người dùng, không chỉ chạy được chức năng.

### 6.12. Hồ sơ tài khoản & đổi mật khẩu

- Trang **Hồ sơ** (`/dashboard/ho-so`, mở từ menu avatar ở header, không nằm ở sidebar) cho chủ tài khoản sửa tên, công ty, SĐT, địa chỉ, email, ảnh đại diện (`PATCH /api/auth/profile`) và đổi mật khẩu riêng (`POST /api/auth/change-password`).
- **Đổi email** được coi là đổi định danh đăng nhập nên kiểm tra định dạng + đảm bảo email mới **chưa được tài khoản khác dùng** trước khi ghi.
- **Đổi mật khẩu** yêu cầu xác minh đúng mật khẩu hiện tại (`verifyPassword` so với hash cũ) trước khi hash mật khẩu mới (bcrypt) và ghi đè; có **rate limit 10 lần/phút/IP** để chống dò mật khẩu.
- **Ảnh đại diện** chỉ nhận data-URL ảnh (`jpeg/png/webp`) đã crop sẵn phía client, chặn payload > 400KB để tránh phình bảng `users`.
- **Lý do:** tách hồ sơ cá nhân khỏi cấu hình cửa hàng (vốn theo `shop_id`) vì đây là thông tin gắn với *tài khoản*, dùng chung cho mọi cửa hàng của người quản trị.

### 6.13. Quản lý chi tiết khách hàng & đơn hàng theo bản ghi

- `PATCH /api/customers/[id]` — chủ shop đổi phân loại khách (`Mới` / `Thường xuyên` / `VIP`) thủ công dựa trên số đơn + chi tiêu hiển thị trên bảng (khách hàng do AI tạo qua chốt đơn mặc định gắn nhãn `Mới`).
- `PATCH /api/orders/[id]` — chủ shop đổi trạng thái đơn (`pending` → `shipping` → `completed`, hoặc `cancelled`).
- Cả hai endpoint đều **xác minh quyền sở hữu cửa hàng** (`assertShopOwner`) trước khi cho sửa: tra `shop_id` của bản ghi rồi đối chiếu với cửa hàng của người đang đăng nhập — chặn một chủ shop sửa dữ liệu của shop khác dù biết `id` bản ghi.
- **Lý do:** hoàn thiện thao tác quản trị (không chỉ xem danh sách) cho hai bảng nghiệp vụ trung tâm, đồng thời củng cố mô hình multi-tenant ở tầng API chi tiết (không chỉ ở API danh sách).

---

## 7. Bảng tính năng

### 7.1. Đã hoàn thiện (chạy thật, đọc/ghi database theo cửa hàng)

| Trang / Chức năng | Mô tả |
|---|---|
| Đăng ký / Đăng nhập | JWT + bcrypt |
| Chọn cửa hàng | Trang chọn cửa hàng sau khi đăng nhập |
| Trang chủ (Tổng quan) | KPI, biểu đồ xu hướng/theo giờ/chuyển đổi, việc cần xử lý |
| Nhân viên AI | Cấu hình tên/ngôn ngữ/giọng điệu; xem trước chat; thống kê thật |
| Sản phẩm | Danh mục theo cửa hàng, thêm sản phẩm |
| Cài đặt cửa hàng | Thông tin, 5 nhóm chính sách, khuyến mãi, FAQ (AI đọc) |
| Hội thoại | Hộp thư theo cửa hàng, đổi trạng thái, nhân viên trả lời thủ công |
| Khách hàng / Đơn hàng | Danh sách theo cửa hàng, lọc/tìm kiếm; đổi phân loại khách và trạng thái đơn theo từng bản ghi |
| Hồ sơ tài khoản | Sửa tên/công ty/SĐT/địa chỉ/email/ảnh đại diện; đổi mật khẩu riêng |
| Báo cáo | Số liệu thật: KPI, biểu đồ, hiệu suất AI, đơn gần đây |
| Quản lý Tags | Phân bố nhãn khách hàng (số liệu thật) |
| Danh sách cửa hàng | Tạo / đổi tên / xoá cửa hàng |
| API Keys | Khóa nhúng công khai + khóa bí mật |
| Widget nhúng + /embed | Chatbot nhúng vào web ngoài, lưu hội thoại; nhận tin nhân viên trả lời (polling 4s) |
| Gói dịch vụ | Gói Free/Pro, thanh usage tin nhắn AI theo tháng, nâng/hạ gói (mô phỏng) |
| AI chốt đơn (function calling) | Khách xác nhận mua trong chat → AI tạo đơn thật (orders + customers + trừ kho) |
| API v1 (server-to-server) | Đồng bộ sản phẩm / xuất hội thoại bằng khóa bí mật `sk_` |

### 7.2. Đang phát triển (placeholder có chủ đích — ngoài phạm vi chuyên đề)

| Trang | Dự kiến |
|---|---|
| Nhân viên | Mời & phân quyền nhiều nhân viên |
| AI Website | AI tự sinh website bán hàng |
| AI Landing Pages | AI tạo trang đích marketing |
| Kết nối đa kênh | Kết nối Facebook/Zalo, gom hội thoại |

---

## 8. Hướng dẫn cài đặt & chạy

```bash
# 1. Cài thư viện
npm install

# 2. Tạo file .env với: URL Supabase, SERVICE_ROLE_KEY, GROQ_API_KEY, JWT secret

# 3. Chạy schema.sql trong Supabase SQL Editor (file idempotent — có thể
#    chạy lại an toàn mỗi khi schema thay đổi, vd: thêm bảng ai_usage / cột plan)

# 4. Chạy app chính
npm run dev            # http://localhost:3001

# 5. (tuỳ chọn) Chạy web demo doanh nghiệp
npm run web-demo       # http://localhost:4000
```

Sau khi đăng ký, tài khoản **chưa có cửa hàng nào** — người dùng tự tạo cửa hàng ở trang *Chọn cửa hàng*; mỗi cửa hàng mới bắt đầu với dữ liệu **rỗng** (chủ shop tự nhập sản phẩm/chính sách, đúng thực tế một cửa hàng mới mở). Muốn có sẵn dữ liệu mẫu TechShop để trình diễn thì gọi một lần `POST /api/seed` (yêu cầu đã đăng nhập) — tạo cửa hàng mặc định và nạp sản phẩm/khách hàng/đơn hàng mẫu.

---

## 9. Giới hạn đã biết & hướng phát triển

- **Trả lời của nhân viên** tới widget dùng polling 4 giây (near-realtime); nâng cấp lên WebSocket / Supabase Realtime nếu cần độ trễ dưới 1 giây.
- **Thanh toán gói dịch vụ** là mô phỏng — chưa tích hợp cổng thanh toán (VNPay/Stripe).
- **Rate limiter & bộ đếm usage** chạy in-memory / đọc-ghi thường, đủ cho 1 instance; triển khai nhiều instance cần chuyển sang Redis / stored procedure atomic.
- **RAG-lite** khớp từ khóa; danh mục cực lớn hoặc câu hỏi mơ hồ nên nâng cấp lên tìm kiếm vector (embeddings).
- **Quản lý Tags** hiện là *view phân bố* nhãn; chưa có thêm/sửa/xoá định nghĩa nhãn tuỳ chỉnh.
- Các trang ở mục 7.2 là placeholder, chưa nối dữ liệu.
- **Web demo** dùng để kiểm thử nhúng, không thuộc sản phẩm nộp.

---

## 10. Kết luận

Dự án đã hoàn thiện luồng cốt lõi của một nền tảng chatbot AI SaaS đa doanh nghiệp: từ đăng ký, tạo cửa hàng, nhập dữ liệu, cấu hình AI, nhúng widget vào website ngoài, đến lưu và quản lý hội thoại — tất cả tách biệt theo từng cửa hàng. Các quyết định thiết kế bám theo chuẩn công nghiệp (tách khóa `pk_`/`sk_`, multi-tenant, dữ liệu sống từ DB, RLS backend-gatekeeper). Phần giao diện phân biệt rạch ròi *tính năng đã chạy* và *đang phát triển*, đảm bảo minh bạch.
