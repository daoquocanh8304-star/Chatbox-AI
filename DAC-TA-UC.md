# Đặc tả Use Case + luồng Activity/Sequence — ChatAI Platform

> File này dựng để **làm prompt** cho Claude (hoặc công cụ vẽ sơ đồ khác) vẽ **Activity Diagram** và **Sequence Diagram** cho từng Use Case. Nội dung được trích trực tiếp từ mã nguồn thật (route + service), không suy đoán.

**Cách dùng:** copy nguyên khối một UC (từ `## UC-xx` đến hết phần "Trình tự tương tác") rồi dán cho Claude kèm câu lệnh, ví dụ:

```
Dựa vào đặc tả use case dưới đây, hãy vẽ giúp tôi:
1. Activity Diagram (dạng PlantUML, dùng @startuml/@enduml, có rẽ nhánh nếu có luồng ngoại lệ)
2. Sequence Diagram (dạng PlantUML, dùng đúng các đối tượng ở mục "Đối tượng tham gia")

<dán đặc tả UC vào đây>
```

Số hiệu UC (UC-01, UC-02...) là đánh số tạm theo nhóm chức năng — nếu báo cáo của bạn đã có bảng UC với số khác (ví dụ UC-21 cho "AI chốt đơn"), hãy đổi lại số cho khớp, nội dung đặc tả vẫn giữ nguyên.

---

## 0. Tác nhân (Actor)

| Tác nhân | Vai trò |
|---|---|
| **Chủ cửa hàng** (Shop Owner) | Người đăng ký tài khoản, tạo/quản lý cửa hàng, cấu hình AI, xem báo cáo |
| **Khách hàng cuối** (End Customer) | Người vào website doanh nghiệp, chat với widget, không cần tài khoản |
| **Nhân viên** | Trả lời thủ công trong hội thoại từ Dashboard (dùng chung tài khoản chủ shop ở bản hiện tại) |
| **AI Chatbot** | Tác nhân hệ thống — đọc dữ liệu, trả lời khách, gọi hàm tạo đơn |
| **Hệ thống doanh nghiệp** (External System) | Phần mềm quản kho/CRM bên ngoài, gọi API v1 bằng khóa bí mật `sk_` |
| **Server (ChatAI)** | Hệ thống trung tâm — luôn là actor nhận ở giữa mọi sequence |

---

## 1. Bảng tổng hợp Use Case

| Mã | Tên UC | Tác nhân chính |
|---|---|---|
| UC-01 | Đăng ký tài khoản | Chủ cửa hàng |
| UC-02 | Đăng nhập | Chủ cửa hàng |
| UC-03 | Đăng xuất | Chủ cửa hàng |
| UC-04 | Chặn truy cập khi chưa đăng nhập | Chủ cửa hàng (guard) |
| UC-05 | Cập nhật hồ sơ tài khoản | Chủ cửa hàng |
| UC-06 | Đổi mật khẩu | Chủ cửa hàng |
| UC-07 | Tạo cửa hàng mới | Chủ cửa hàng |
| UC-08 | Đổi tên cửa hàng | Chủ cửa hàng |
| UC-09 | Xoá cửa hàng | Chủ cửa hàng |
| UC-10 | Chọn cửa hàng đang làm việc | Chủ cửa hàng |
| UC-11 | Cấu hình AI (Nhân viên AI) | Chủ cửa hàng |
| UC-12 | Quản lý sản phẩm | Chủ cửa hàng |
| UC-13 | Cài đặt thông tin/chính sách/khuyến mãi/FAQ cửa hàng | Chủ cửa hàng |
| UC-14 | Quản lý khóa API (tạo/xoá pk_, sk_) | Chủ cửa hàng |
| UC-15 | Lấy khóa nhúng widget | Chủ cửa hàng |
| UC-16 | Khách chat với AI qua widget nhúng | Khách hàng cuối, AI |
| UC-17 | Nhân viên trả lời thủ công trong hội thoại | Nhân viên |
| UC-18 | Xem/lọc danh sách hội thoại | Chủ cửa hàng |
| UC-19 | AI tự động chốt đơn hàng (function calling) | AI, Khách hàng cuối |
| UC-20 | Xem/lọc danh sách khách hàng | Chủ cửa hàng |
| UC-21 | Đổi phân loại khách hàng | Chủ cửa hàng |
| UC-22 | Xem/lọc danh sách đơn hàng | Chủ cửa hàng |
| UC-23 | Đổi trạng thái đơn hàng | Chủ cửa hàng |
| UC-24 | Xem báo cáo/thống kê | Chủ cửa hàng |
| UC-25 | Xem & đổi gói dịch vụ | Chủ cửa hàng |
| UC-26 | Seed dữ liệu mẫu (demo) | Chủ cửa hàng |
| UC-27 | Đồng bộ danh mục sản phẩm qua API v1 | Hệ thống doanh nghiệp |
| UC-28 | Xuất hội thoại qua API v1 | Hệ thống doanh nghiệp |

---

## UC-01: Đăng ký tài khoản

- **Tác nhân chính:** Chủ cửa hàng
- **Mô tả:** Người dùng mới tạo tài khoản để sử dụng nền tảng.
- **Điều kiện tiên quyết:** Chưa có tài khoản với email đăng ký.
- **Luồng sự kiện chính (Activity):**
  1. Chủ cửa hàng mở form Đăng ký, nhập họ tên, email, mật khẩu.
  2. Server kiểm tra rate limit (tối đa 5 lượt/IP/phút).
  3. Server kiểm tra đủ trường bắt buộc.
  4. Server kiểm tra định dạng email hợp lệ.
  5. Server kiểm tra mật khẩu ≥ 6 ký tự.
  6. Server kiểm tra email đã tồn tại chưa.
  7. Server băm mật khẩu (bcrypt) và tạo bản ghi `users`.
  8. Server ký JWT (7 ngày) và set cookie `auth_token` (httpOnly).
  9. Trả về tài khoản vừa tạo — **chưa có cửa hàng nào**.
  10. Chuyển hướng sang trang "Chọn cửa hàng".
- **Luồng ngoại lệ:**
  - A1 (bước 2): Vượt rate limit → trả lỗi 429, yêu cầu đợi.
  - A2 (bước 3-5): Thiếu trường/sai định dạng/mật khẩu ngắn → lỗi 400.
  - A3 (bước 6): Email đã tồn tại → lỗi 409.
- **Hậu điều kiện:** Có bản ghi `users` mới, đã đăng nhập (có cookie phiên), 0 cửa hàng.
- **Đối tượng tham gia (Sequence):** Chủ cửa hàng, Frontend (trang Đăng ký), `POST /api/auth/register`, `users-db.ts` (findUserByEmail, createUser), `auth.ts` (hashPassword, signToken), Database (bảng `users`).
- **Trình tự tương tác (Sequence):**
  1. Chủ cửa hàng → Frontend: nhập thông tin, bấm "Đăng ký".
  2. Frontend → API `POST /api/auth/register`: gửi {name, email, password}.
  3. API → rate-limit: kiểm tra giới hạn IP.
  4. API → API: validate input.
  5. API → users-db: `findUserByEmail(email)`.
  6. users-db → Database: SELECT users WHERE email=?.
  7. Database → users-db → API: không tìm thấy (hợp lệ để tạo mới).
  8. API → auth: `hashPassword(password)`.
  9. API → users-db: `createUser({name, email, passwordHash})`.
  10. users-db → Database: INSERT INTO users.
  11. API → auth: `signToken({userId, email, name})`.
  12. API → Frontend: 201 Created {user, token} + Set-Cookie auth_token.
  13. Frontend → Chủ cửa hàng: chuyển hướng trang "Chọn cửa hàng".

---

## UC-02: Đăng nhập

- **Tác nhân chính:** Chủ cửa hàng
- **Điều kiện tiên quyết:** Đã có tài khoản.
- **Luồng sự kiện chính:**
  1. Nhập email + mật khẩu, bấm "Đăng nhập".
  2. Server kiểm tra rate limit (10 lượt/IP/phút).
  3. Server tìm user theo email.
  4. Server so khớp mật khẩu với hash đã lưu (bcrypt compare).
  5. Server ký JWT, set cookie `auth_token`.
  6. Trả về thông tin user + chuyển hướng Dashboard/Chọn cửa hàng.
- **Luồng ngoại lệ:**
  - A1: Vượt rate limit → 429.
  - A2: Email không tồn tại hoặc sai mật khẩu → 401 "Email hoặc mật khẩu không đúng" (thông báo gộp, không lộ email nào tồn tại).
- **Hậu điều kiện:** Có cookie phiên hợp lệ.
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `POST /api/auth/login`, `users-db.ts`, `auth.ts` (verifyPassword, signToken), Database.
- **Trình tự tương tác:**
  1. Chủ cửa hàng → Frontend: nhập email/mật khẩu.
  2. Frontend → API `POST /api/auth/login`.
  3. API → rate-limit: kiểm tra.
  4. API → users-db: `findUserByEmail`.
  5. Database → API: trả bản ghi user (hoặc null).
  6. API → auth: `verifyPassword(password, hash)`.
  7. [đúng] API → auth: `signToken(...)` → API → Frontend: 200 {user, token} + Set-Cookie.
  8. [sai] API → Frontend: 401 lỗi.

---

## UC-03: Đăng xuất

- **Tác nhân chính:** Chủ cửa hàng
- **Luồng sự kiện chính:**
  1. Bấm nút Đăng xuất (ở Dashboard hoặc trang Chọn cửa hàng).
  2. Frontend gọi `POST /api/auth/logout`.
  3. Server set cookie `auth_token` rỗng, Max-Age=0 (xoá cookie).
  4. Frontend xoá token phía client (nếu lưu thêm ở localStorage/state).
  5. Chuyển hướng về trang chủ.
- **Hậu điều kiện:** Không còn phiên đăng nhập hợp lệ.
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `POST /api/auth/logout`.
- **Trình tự tương tác:**
  1. Chủ cửa hàng → Frontend: bấm Đăng xuất.
  2. Frontend → API `POST /api/auth/logout`.
  3. API → Frontend: 200 + Set-Cookie (xoá).
  4. Frontend → Frontend: xoá state đăng nhập.
  5. Frontend → Chủ cửa hàng: chuyển về trang chủ.

---

## UC-04: Chặn truy cập khi chưa đăng nhập (route guard)

- **Tác nhân chính:** Chủ cửa hàng (chưa xác thực)
- **Mô tả:** Use case phụ trợ (`<<include>>` vào mọi UC trong khu vực `/dashboard/*` và `/chon-cua-hang`), thực hiện bởi `proxy.ts` (middleware Next.js 16).
- **Luồng sự kiện chính:**
  1. Người dùng truy cập trực tiếp URL `/dashboard/...` hoặc `/chon-cua-hang`.
  2. `proxy.ts` đọc cookie `auth_token`.
  3. Nếu có token → xác minh chữ ký JWT (`jwtVerify`).
  4. Hợp lệ → cho qua (`NextResponse.next()`).
- **Luồng ngoại lệ:**
  - A1: Không có cookie, hoặc token hỏng/hết hạn → redirect về `/?auth=login` (trang chủ tự mở modal đăng nhập); nếu có cookie hỏng thì xoá cookie đó luôn.
- **Hậu điều kiện:** Chỉ người có JWT hợp lệ mới vào được khu vực quản trị.
- **Đối tượng tham gia:** Chủ cửa hàng, `proxy.ts`, `jose` (jwtVerify).
- **Trình tự tương tác:**
  1. Chủ cửa hàng → Trình duyệt: gõ URL `/dashboard`.
  2. Trình duyệt → proxy.ts: request kèm cookie.
  3. proxy.ts → jose: `jwtVerify(token, secret)`.
  4. [hợp lệ] proxy.ts → Trình duyệt: cho qua, render trang Dashboard.
  5. [không hợp lệ] proxy.ts → Trình duyệt: redirect 302 → `/?auth=login`.

---

## UC-05: Cập nhật hồ sơ tài khoản

- **Tác nhân chính:** Chủ cửa hàng
- **Điều kiện tiên quyết:** Đã đăng nhập.
- **Luồng sự kiện chính:**
  1. Mở trang Hồ sơ (`/dashboard/ho-so`) từ menu avatar.
  2. Sửa tên/công ty/SĐT/địa chỉ/email/ảnh đại diện, bấm Lưu.
  3. Server xác thực JWT.
  4. Nếu có đổi avatar: kiểm tra đúng định dạng data-URL ảnh (jpeg/png/webp) và dung lượng ≤ 400KB.
  5. Nếu có đổi tên: không được rỗng.
  6. Nếu có đổi email: kiểm tra định dạng hợp lệ + email chưa được tài khoản khác dùng.
  7. Nếu có đổi SĐT: kiểm tra định dạng.
  8. Ghi các trường được truyền vào bảng `users`.
  9. Trả về hồ sơ mới, Frontend cập nhật giao diện.
- **Luồng ngoại lệ:**
  - A1: Chưa đăng nhập/token hỏng → 401.
  - A2: Ảnh sai định dạng/quá lớn → 400.
  - A3: Tên rỗng → 400.
  - A4: Email sai định dạng → 400; email trùng tài khoản khác → 409.
  - A5: SĐT sai định dạng → 400.
  - A6: DB chưa chạy migration thêm cột hồ sơ → 500 kèm hướng dẫn chạy `schema.sql` mục 9b.
- **Hậu điều kiện:** Bảng `users` được cập nhật đúng các trường gửi lên.
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend (trang Hồ sơ), `PATCH /api/auth/profile`, `users-db.ts` (findUserById, findUserByEmail, updateUserProfile), Database.
- **Trình tự tương tác:**
  1. Chủ cửa hàng → Frontend: sửa form hồ sơ, bấm Lưu.
  2. Frontend → API `PATCH /api/auth/profile`: gửi các trường thay đổi.
  3. API → auth: `verifyToken`.
  4. API → users-db: `findUserById(userId)`.
  5. [đổi email] API → users-db: `findUserByEmail(newEmail)` → kiểm tra trùng.
  6. API → API: validate avatar/tên/SĐT.
  7. API → users-db: `updateUserProfile(id, fields)`.
  8. users-db → Database: UPDATE users SET ... WHERE id=?.
  9. API → Frontend: 200 {user}.
  10. Frontend → Chủ cửa hàng: hiển thị thông báo cập nhật thành công.

---

## UC-06: Đổi mật khẩu

- **Tác nhân chính:** Chủ cửa hàng
- **Điều kiện tiên quyết:** Đã đăng nhập, biết mật khẩu hiện tại.
- **Luồng sự kiện chính:**
  1. Ở trang Hồ sơ, nhập mật khẩu hiện tại + mật khẩu mới, bấm "Đổi mật khẩu".
  2. Server kiểm tra rate limit (10 lần/phút/IP).
  3. Server xác thực JWT, lấy user.
  4. Kiểm tra đủ 2 trường, mật khẩu mới ≥ 6 ký tự.
  5. So khớp mật khẩu hiện tại với hash lưu trong DB.
  6. Băm mật khẩu mới, ghi đè `password_hash`.
  7. Trả thông báo thành công.
- **Luồng ngoại lệ:**
  - A1: Vượt rate limit → 429.
  - A2: Thiếu trường/mật khẩu mới < 6 ký tự → 400.
  - A3: Mật khẩu hiện tại sai → 400.
- **Hậu điều kiện:** `password_hash` được cập nhật; phiên đăng nhập hiện tại (cookie) không bị huỷ (không tự đăng xuất).
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `POST /api/auth/change-password`, `auth.ts` (verifyPassword, hashPassword), `users-db.ts` (updateUserPassword), Database.
- **Trình tự tương tác:**
  1. Chủ cửa hàng → Frontend: nhập mật khẩu cũ/mới.
  2. Frontend → API `POST /api/auth/change-password`: {current, next}.
  3. API → rate-limit: kiểm tra.
  4. API → auth: `verifyToken` → users-db: `findUserById`.
  5. API → auth: `verifyPassword(current, me.password_hash)`.
  6. [sai] API → Frontend: 400 "Mật khẩu hiện tại không đúng".
  7. [đúng] API → auth: `hashPassword(next)`.
  8. API → users-db: `updateUserPassword(id, hash)` → Database: UPDATE.
  9. API → Frontend: 200 "Đã đổi mật khẩu".

---

## UC-07: Tạo cửa hàng mới

- **Tác nhân chính:** Chủ cửa hàng
- **Luồng sự kiện chính:**
  1. Ở trang "Chọn cửa hàng", bấm "Tạo cửa hàng", nhập tên.
  2. Server xác thực JWT.
  3. Kiểm tra tên không rỗng.
  4. Tạo bản ghi `shops` mới gắn `user_id`.
  5. Trả về cửa hàng vừa tạo — **dữ liệu rỗng** (chủ shop tự nhập sản phẩm/chính sách sau).
  6. Frontend thêm cửa hàng vào danh sách, cho chọn vào Dashboard.
- **Luồng ngoại lệ:** Chưa đăng nhập → 401; tên rỗng → 400.
- **Hậu điều kiện:** Có thêm 1 bản ghi `shops`; tài khoản có thể sở hữu nhiều cửa hàng.
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `POST /api/shops`, `shops.ts` (createShop), Database.
- **Trình tự tương tác:**
  1. Chủ cửa hàng → Frontend: nhập tên cửa hàng.
  2. Frontend → API `POST /api/shops`: {name}.
  3. API → auth: verifyToken.
  4. API → shops.ts: `createShop(userId, name)`.
  5. shops.ts → Database: INSERT INTO shops.
  6. API → Frontend: 201 {shop}.
  7. Frontend → Chủ cửa hàng: hiển thị cửa hàng mới trong danh sách.

---

## UC-08: Đổi tên cửa hàng

- **Tác nhân chính:** Chủ cửa hàng
- **Luồng sự kiện chính:**
  1. Ở trang danh sách cửa hàng, chọn "Đổi tên", nhập tên mới.
  2. Server xác thực JWT + kiểm tra `assertShopOwner(userId, shopId)`.
  3. Kiểm tra tên không rỗng.
  4. UPDATE `shops.name`.
  5. Trả về cửa hàng đã cập nhật.
- **Luồng ngoại lệ:** Không phải chủ sở hữu / không tìm thấy cửa hàng → 404; tên rỗng → 400.
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `PATCH /api/shops/[id]`, `shops.ts` (assertShopOwner), Database.
- **Trình tự tương tác:**
  1. Chủ cửa hàng → Frontend: sửa tên, xác nhận.
  2. Frontend → API `PATCH /api/shops/[id]`: {name}.
  3. API → shops.ts: `assertShopOwner(userId, id)`.
  4. [không phải chủ] API → Frontend: 404.
  5. [là chủ] API → Database: UPDATE shops SET name=?.
  6. API → Frontend: 200 {shop}.

---

## UC-09: Xoá cửa hàng

- **Tác nhân chính:** Chủ cửa hàng
- **Điều kiện tiên quyết:** Tài khoản có ≥ 2 cửa hàng (không cho xoá cửa hàng cuối cùng).
- **Luồng sự kiện chính:**
  1. Chọn "Xoá cửa hàng", xác nhận.
  2. Server xác thực + `assertShopOwner`.
  3. Đếm số cửa hàng của tài khoản.
  4. Xoá toàn bộ dữ liệu con gắn `shop_id`: `api_keys`, `ai_config`, `conversations`, `products`, `customers`, `orders`, `shop_settings`, `ai_usage` (chạy song song).
  5. Xoá bản ghi `shops`.
  6. Trả kết quả thành công.
- **Luồng ngoại lệ:**
  - A1: Không phải chủ sở hữu → 404.
  - A2: Chỉ còn 1 cửa hàng → 400 "Phải còn ít nhất 1 cửa hàng".
- **Hậu điều kiện:** Toàn bộ dữ liệu của cửa hàng bị xoá vĩnh viễn (cascade thủ công ở tầng service, không dùng FK cascade).
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `DELETE /api/shops/[id]`, `shops.ts`, Database (8 bảng con + bảng `shops`).
- **Trình tự tương tác:**
  1. Chủ cửa hàng → Frontend: xác nhận xoá.
  2. Frontend → API `DELETE /api/shops/[id]`.
  3. API → shops.ts: `assertShopOwner`.
  4. API → Database: đếm `shops WHERE user_id=?`.
  5. [≤1] API → Frontend: 400.
  6. [>1] API → Database: DELETE song song 8 bảng con theo `shop_id`.
  7. API → Database: DELETE FROM shops WHERE id=?.
  8. API → Frontend: 200 {success:true}.

---

## UC-10: Chọn cửa hàng đang làm việc

- **Tác nhân chính:** Chủ cửa hàng
- **Luồng sự kiện chính:**
  1. Sau đăng nhập/đăng ký, Frontend gọi `GET /api/shops` lấy danh sách cửa hàng của tài khoản.
  2. Nếu danh sách rỗng → hiển thị màn hình "Tạo cửa hàng đầu tiên" (dẫn sang UC-07).
  3. Nếu có ≥1 cửa hàng → hiển thị lưới cửa hàng (tối đa 5/hàng, tự xuống hàng và căn giữa).
  4. Chủ cửa hàng bấm chọn 1 cửa hàng.
  5. Frontend lưu `shop_id` đang chọn vào `ShopContext`, chuyển vào Dashboard.
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend (trang Chọn cửa hàng), `GET /api/shops`, `shops.ts` (listShops), Database.
- **Trình tự tương tác:**
  1. Frontend → API `GET /api/shops`.
  2. API → shops.ts: `listShops(userId)` (KHÔNG tự tạo gì).
  3. Database → API: danh sách `shops WHERE user_id=?`.
  4. API → Frontend: 200 {shops}.
  5. Chủ cửa hàng → Frontend: chọn 1 cửa hàng.
  6. Frontend → Frontend: set `ShopContext`, điều hướng `/dashboard`.

---

## UC-11: Cấu hình AI (Nhân viên AI)

- **Tác nhân chính:** Chủ cửa hàng
- **Luồng sự kiện chính:**
  1. Mở trang "Nhân viên AI", chỉnh tên trợ lý, ngôn ngữ, giọng điệu (tone), tình huống đặc biệt, phong cách, hướng dẫn nâng cao.
  2. Frontend gọi `PATCH /api/ai-config` kèm `shopId`.
  3. Server xác thực + `assertShopOwner`.
  4. Server upsert bảng `ai_config` (theo `shop_id`, chỉ ghi các trường trong whitelist).
  5. Chủ cửa hàng dùng ô "Xem trước" để chat thử — gọi thẳng `/api/chat` với `shopId` (không apiKey), không trừ hạn mức.
- **Luồng ngoại lệ:** Thiếu/sai cửa hàng → 400.
- **Hậu điều kiện:** `ai_config` cập nhật, ảnh hưởng ngay tới system prompt của AI cho cửa hàng đó.
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `PATCH /api/ai-config`, Database (`ai_config`), (Xem trước dùng lại UC-16 luồng chat với `isAuthenticatedPreview=true`).
- **Trình tự tương tác:**
  1. Chủ cửa hàng → Frontend: sửa cấu hình, Lưu.
  2. Frontend → API `PATCH /api/ai-config`: {shopId, agent_name, language, tone, ...}.
  3. API → shops.ts: `assertShopOwner`.
  4. API → Database: UPSERT ai_config (onConflict shop_id).
  5. API → Frontend: 200 {config}.

---

## UC-12: Quản lý sản phẩm

- **Tác nhân chính:** Chủ cửa hàng
- **Luồng sự kiện chính (thêm sản phẩm):**
  1. Mở trang Sản phẩm, bấm "Thêm sản phẩm", nhập mã, tên, danh mục, giá, tồn kho, mô tả, bảo hành...
  2. Frontend gọi `POST /api/products` kèm `shopId`.
  3. Server xác thực + `assertShopOwner`.
  4. INSERT vào bảng `products` gắn `shop_id`.
  5. Trả về sản phẩm vừa tạo, cập nhật danh sách.
- **Luồng khác:**
  - Xem danh sách: `GET /api/products?shop=&search=&category=` (lọc theo tên/mã, theo danh mục).
  - Sửa: `PATCH /api/products/[id]` — kiểm tra `ownsProduct` (tra `shop_id` của sản phẩm rồi `assertShopOwner`) trước khi cho sửa; không cho đổi `shop_id`.
  - Xoá: `DELETE /api/products/[id]` — cùng cơ chế kiểm quyền.
- **Luồng ngoại lệ:** Thiếu/sai cửa hàng → 400; sửa/xoá sản phẩm không thuộc quyền → 403.
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `/api/products`, `/api/products/[id]`, `shops.ts`, Database (`products`).
- **Trình tự tương tác (thêm sản phẩm):**
  1. Chủ cửa hàng → Frontend: nhập thông tin sản phẩm.
  2. Frontend → API `POST /api/products`: {shopId, id, name, price, ...}.
  3. API → shops.ts: `assertShopOwner(userId, shopId)`.
  4. API → Database: INSERT INTO products.
  5. API → Frontend: 201 {product}.

---

## UC-13: Cài đặt thông tin/chính sách/khuyến mãi/FAQ cửa hàng

- **Tác nhân chính:** Chủ cửa hàng
- **Luồng sự kiện chính:**
  1. Mở trang "Cài đặt cửa hàng", điền thông tin cơ bản (tên, hotline, email, địa chỉ, giờ làm việc), 5 nhóm chính sách (đổi trả, bảo hành, vận chuyển, thanh toán, trả góp), khuyến mãi, FAQ.
  2. Frontend gọi `PATCH /api/shop-settings` kèm `shopId`.
  3. Server xác thực + `assertShopOwner`.
  4. Server chỉ ghi các cột trong whitelist `EDITABLE`, upsert theo `shop_id`.
  5. Dữ liệu này chính là **nguồn kiến thức AI đọc** để trả lời khách (UC-16).
- **Luồng khác:** `GET /api/shop-settings?shop=...` — nếu chưa có bản ghi, trả về mẫu rỗng (`blankShopSettings`).
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `/api/shop-settings`, Database (`shop_settings`).
- **Trình tự tương tác:**
  1. Chủ cửa hàng → Frontend: sửa thông tin, Lưu.
  2. Frontend → API `PATCH /api/shop-settings`: {shopId, ...EDITABLE fields}.
  3. API → shops.ts: `assertShopOwner`.
  4. API → Database: UPSERT shop_settings (onConflict shop_id).
  5. API → Frontend: 200 {settings}.

---

## UC-14: Quản lý khóa API (tạo/xoá pk_, sk_)

- **Tác nhân chính:** Chủ cửa hàng
- **Luồng sự kiện chính (tạo khóa):**
  1. Mở trang "API Keys", chọn loại khóa (`publishable` = pk_, `secret` = sk_), đặt tên, bấm Tạo.
  2. Server xác thực + `assertShopOwner`.
  3. Server sinh chuỗi ngẫu nhiên 24 byte (`crypto.randomBytes`), ghép tiền tố `chatai_pk_`/`chatai_sk_`.
  4. INSERT vào `api_keys` (lưu cả `key_full` và `key_display` che bớt ký tự).
  5. Trả **khóa đầy đủ đúng 1 lần** cho client hiển thị/copy — sau đó chỉ hiển thị dạng che (`key_display`).
- **Luồng khác:**
  - Xem lại khóa đầy đủ: `GET /api/api-keys/[id]` (chỉ chủ sở hữu, so khớp `user_id`).
  - Xoá khóa: `DELETE /api/api-keys/[id]`.
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `/api/api-keys`, `/api/api-keys/[id]`, `crypto.randomBytes`, Database (`api_keys`).
- **Trình tự tương tác (tạo khóa):**
  1. Chủ cửa hàng → Frontend: chọn loại khóa, đặt tên.
  2. Frontend → API `POST /api/api-keys`: {name, type, shopId}.
  3. API → shops.ts: `assertShopOwner`.
  4. API → crypto: `randomBytes(24)` → sinh `key_full`.
  5. API → Database: INSERT INTO api_keys.
  6. API → Frontend: 201 {key, key_full}.
  7. Frontend → Chủ cửa hàng: hiển thị khóa đầy đủ 1 lần, nhắc lưu lại.

---

## UC-15: Lấy khóa nhúng widget

- **Tác nhân chính:** Chủ cửa hàng
- **Mô tả:** Lấy đoạn mã `<script>` để dán vào website doanh nghiệp.
- **Luồng sự kiện chính:**
  1. Mở trang "Widget nhúng", Frontend gọi `GET /api/widget-key?shop=...`.
  2. Server xác thực + `assertShopOwner`.
  3. Tìm khóa `publishable` cũ nhất của cửa hàng.
  4. Nếu chưa có → tự sinh 1 khóa `pk_` mới (mỗi cửa hàng đúng 1 khóa nhúng).
  5. Trả `key_full` để Frontend dựng đoạn `<script src="widget.js" data-key="chatai_pk_...">`.
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `GET /api/widget-key`, Database (`api_keys`).
- **Trình tự tương tác:**
  1. Frontend → API `GET /api/widget-key?shop=...`.
  2. API → shops.ts: `assertShopOwner`.
  3. API → Database: SELECT api_keys WHERE shop_id=? AND type='publishable'.
  4. [chưa có] API → Database: INSERT khóa `pk_` mới.
  5. API → Frontend: 200 {key_full, key_display}.
  6. Frontend → Chủ cửa hàng: hiển thị đoạn mã nhúng để copy.

---

## UC-16: Khách chat với AI qua widget nhúng

- **Tác nhân chính:** Khách hàng cuối, AI Chatbot
- **Điều kiện tiên quyết:** Doanh nghiệp đã nhúng `widget.js` với `data-key=pk_...` vào website của họ; cửa hàng chưa hết hạn mức tin nhắn tháng.
- **Luồng sự kiện chính:**
  1. Khách vào website doanh nghiệp, bấm bong bóng chat → `widget.js` mở `iframe` trỏ `/embed?key=pk_...`.
  2. Trang `/embed` gọi `GET /api/widget/config?key=...` lấy tên trợ lý + lời chào (chỉ trả trường an toàn, không lộ `situation/style/advanced`).
  3. Khách gõ tin nhắn, Frontend gọi `POST /api/chat` kèm `apiKey` + lịch sử `messages`.
  4. Server `resolveApiKey(apiKey)` → xác định `shop_id` (chặn nếu khóa sai/không active).
  5. Server kiểm tra rate limit (30 lượt/shop/phút, 15 lượt/IP/phút).
  6. Server kiểm tra hạn mức gói (`checkQuota`) — vì đây là request thật từ widget (không phải preview).
  7. Server đọc `ai_config` + kiến thức cửa hàng (`shop_settings`, `products`) qua `getShopKnowledge`.
  8. Server lọc sản phẩm liên quan câu hỏi (RAG-lite: `filterRelevantProducts`, tối đa 15 sản phẩm).
  9. Server tăng bộ đếm `ai_usage` (fire-and-forget).
  10. Server dựng system prompt (`buildSystemPrompt`) và gọi Groq (`llama-3.3-70b-versatile`) ở chế độ streaming, bật `tools=[create_order]`.
  11. AI trả lời từng đoạn (SSE) — Frontend hiển thị dần như đang gõ.
  12. Frontend lưu hội thoại: `POST /api/conversations` (lần đầu) rồi `PATCH /api/conversations/[id]` (các lượt sau) để cập nhật `messages`.
- **Luồng ngoại lệ:**
  - A1: Khóa nhúng sai/vô hiệu → trả tin nhắn lỗi dạng SSE, không lộ trạng thái hệ thống.
  - A2: Vượt rate limit → SSE báo "gửi quá nhanh".
  - A3: Hết hạn mức gói → SSE báo mời liên hệ trực tiếp cửa hàng, **không gọi Groq** (tiết kiệm chi phí).
  - A4: Groq lỗi (429/khác) → SSE trả thông báo lỗi phù hợp.
  - A5: Nếu AI xác định đủ điều kiện chốt đơn → rẽ sang UC-19.
- **Hậu điều kiện:** Có bản ghi `conversations` lưu toàn bộ lịch sử chat của khách; bộ đếm `ai_usage` tăng thêm 1.
- **Đối tượng tham gia:** Khách hàng cuối, `widget.js`, trang `/embed`, `GET /api/widget/config`, `POST /api/chat`, `resolveApiKey`, `checkQuota`/`incrementUsage`, `getShopKnowledge`, `chat.ts` (createChatStream), Groq API, `POST/PATCH /api/conversations`, Database.
- **Trình tự tương tác:**
  1. Khách hàng cuối → widget.js: bấm mở chat.
  2. widget.js → Trình duyệt: mở iframe `/embed?key=pk_...`.
  3. /embed → API `GET /api/widget/config?key=...`.
  4. API → `resolveApiKey(key, "publishable")` → Database: tra `api_keys`.
  5. API → Database: SELECT ai_config (agent_name, greeting) → API → /embed: {agent_name, greeting}.
  6. Khách hàng cuối → /embed: gõ tin nhắn, gửi.
  7. /embed → API `POST /api/chat`: {messages, apiKey}.
  8. API → api-keys: `resolveApiKey(apiKey)` → shopId.
  9. API → rate-limit: kiểm tra shop + IP.
  10. API → usage.ts: `checkQuota(shopId)`.
  11. [hết hạn mức] API → /embed: SSE thông báo hết hạn mức — **kết thúc**.
  12. [còn hạn mức] API → shop-knowledge: `getShopKnowledge(shopId)` → Database: SELECT shop_settings, products.
  13. API → shop-knowledge: `filterRelevantProducts(products, latestMessage)`.
  14. API → usage.ts: `incrementUsage(shopId)` (không chờ kết quả).
  15. API → chat.ts: `createChatStream(messages, config, knowledge, shopId)`.
  16. chat.ts → Groq API: `chat.completions.create({stream:true, tools:[create_order]})`.
  17. Groq API → chat.ts: trả từng đoạn text (streaming).
  18. chat.ts → API → /embed: SSE `data: {text}` từng đoạn.
  19. /embed → Khách hàng cuối: hiển thị câu trả lời dần dần.
  20. /embed → API `POST /api/conversations` hoặc `PATCH /api/conversations/[id]`: lưu `messages` mới nhất.
  21. API → Database: INSERT/UPDATE conversations.

---

## UC-17: Nhân viên trả lời thủ công trong hội thoại

- **Tác nhân chính:** Nhân viên (qua Dashboard)
- **Luồng sự kiện chính:**
  1. Mở trang "Hội thoại", chọn 1 hội thoại đang chờ xử lý.
  2. Gõ câu trả lời, Frontend gọi `PATCH /api/conversations/[id]` kèm JWT, thêm tin nhắn vào mảng `messages` (đánh dấu vai trò nhân viên).
  3. Server xác thực quyền: JWT hợp lệ **và** là chủ sở hữu cửa hàng của hội thoại đó (`authorize()`).
  4. Server UPDATE `messages` + `updated_at`.
  5. Phía widget của khách: `iframe /embed` **polling GET `/api/conversations/[id]?key=pk_...` mỗi 4 giây** (chỉ khi tab hiển thị và AI không đang stream) để phát hiện tin nhắn mới, hiển thị avatar "NV" (xanh lá) phân biệt với AI.
- **Luồng ngoại lệ:**
  - A1: Không có JWT hợp lệ và cũng không đúng `apiKey` của hội thoại → 401/403.
  - A2: Hội thoại không tồn tại → 404.
- **Đối tượng tham gia:** Nhân viên, Frontend (Dashboard), `PATCH /api/conversations/[id]`, `GET /api/conversations/[id]` (widget polling), Database (`conversations`).
- **Trình tự tương tác:**
  1. Nhân viên → Frontend: gõ trả lời, gửi.
  2. Frontend → API `PATCH /api/conversations/[id]`: {messages, apiKey?}.
  3. API → API: `authorize()` — kiểm JWT + `assertShopOwner` hoặc kiểm `apiKey` trùng `shop_id`.
  4. API → Database: UPDATE conversations SET messages=?, updated_at=now().
  5. API → Frontend: 200 {success:true}.
  6. (song song, lặp mỗi 4s) widget.js/embed → API `GET /api/conversations/[id]?key=pk_...`.
  7. API → API: `authorize()` theo apiKey.
  8. API → Database: SELECT messages, updated_at.
  9. API → embed: trả `messages` mới nhất → hiển thị cho Khách hàng cuối.

---

## UC-18: Xem/lọc danh sách hội thoại

- **Tác nhân chính:** Chủ cửa hàng
- **Luồng sự kiện chính:**
  1. Mở trang "Hội thoại", chọn bộ lọc trạng thái (`pending`/`resolved`/`all`) và/hoặc từ khóa tìm kiếm (tên/SĐT khách).
  2. Frontend gọi `GET /api/conversations?shop=&status=&search=`.
  3. Server xác thực + `assertShopOwner`.
  4. Server escape chuỗi tìm kiếm (`escapeSearch`) trước khi ghép vào filter PostgREST (chống filter injection).
  5. Trả danh sách hội thoại khớp điều kiện, sắp theo `updated_at` giảm dần.
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `GET /api/conversations`, `escapeSearch`, Database.
- **Trình tự tương tác:**
  1. Chủ cửa hàng → Frontend: chọn filter/tìm kiếm.
  2. Frontend → API `GET /api/conversations?shop=&status=&search=`.
  3. API → shops.ts: `assertShopOwner`.
  4. API → sanitize.ts: `escapeSearch(search)`.
  5. API → Database: SELECT conversations WHERE shop_id=? [AND status=?] [AND ilike search].
  6. API → Frontend: 200 {conversations}.

---

## UC-19: AI tự động chốt đơn hàng (function calling)

- **Tác nhân chính:** AI Chatbot, Khách hàng cuối
- **Mô tả:** Trong lúc chat (UC-16), khi khách xác nhận muốn mua, AI tự tạo đơn hàng thật thay vì chỉ tư vấn.
- **Điều kiện tiên quyết:** Đang trong 1 phiên chat có `shopId` xác định (bật `enableOrdering`).
- **Luồng sự kiện chính:**
  1. AI phân tích hội thoại theo đúng trình tự bắt buộc trong system prompt: (1) hỏi khách có muốn lên đơn → (2) xin tên rồi SĐT → (3) tóm tắt đơn + tổng tiền + hỏi xác nhận → (4) khách đồng ý.
  2. Khi khách trả lời đồng ý ở bước cuối, AI gọi hàm `create_order` với tham số **chỉ gồm** `customer_name`, `customer_phone`, `items[{product_id, quantity}]` — **không tự tính giá**.
  3. Server nhận lời gọi hàm, kiểm tra **chốt chặn xác nhận 2 bước** (không tin riêng lời AI):
     - (a) AI có từng tóm tắt đơn & hỏi xác nhận trong 6 tin gần nhất không (`summaryWasAsked`).
     - (b) Tin nhắn mới nhất của khách có phải câu đồng ý ngắn gọn không (`isAffirmative`).
  4. **Nếu cả (a) và (b) đúng** → gọi `createOrderFromChat`: đọc giá/tồn kho thật từ `products`, validate SĐT + số lượng (≤20/SP) + đủ kho, ghi `orders` (mã `DH-xxxx`, kênh `chatbot`), trừ tồn kho, tạo/cập nhật `customers` theo SĐT.
  5. **Nếu chưa đủ điều kiện** → chỉ gọi `quoteOrderFromChat` (báo giá, KHÔNG ghi DB), trả `needs_confirmation` (đã đủ tên/SĐT, chờ đồng ý) hoặc `needs_customer_info` (chưa đủ tên/SĐT) kèm tổng tiền tính từ DB.
  6. Server gửi kết quả (đơn tạo thành công / cần xác nhận / lỗi) lại cho Groq ở lượt gọi thứ 2 để AI viết câu phản hồi cuối cùng cho khách (vẫn streaming).
  7. Khách nhận câu trả lời có mã đơn (nếu thành công) hoặc câu hỏi xác nhận/bổ sung (nếu chưa đủ điều kiện).
- **Luồng ngoại lệ:**
  - A1: Tham số hàm không parse được JSON → trả lỗi "Tham số đặt hàng không hợp lệ".
  - A2: Thiếu tên/SĐT hợp lệ, mã sản phẩm không tồn tại, không đủ tồn kho, số lượng > 20/sản phẩm → `createOrderFromChat`/`quoteOrderFromChat` trả `success:false` kèm lý do, AI báo khách và không tạo đơn.
  - A3: Khách chưa xác nhận (chỉ mới cung cấp đủ tên/SĐT) → `needs_confirmation`, đơn KHÔNG được ghi.
  - A4: Khách mới bày tỏ ý định mua, chưa có tên/SĐT → `needs_customer_info`, AI hỏi ý định trước khi xin thông tin.
- **Hậu điều kiện (thành công):** Có bản ghi `orders` mới; tồn kho `products` giảm; `customers` được tạo/cập nhật tổng đơn & tổng chi.
- **Đối tượng tham gia:** Khách hàng cuối, AI (Groq), `chat.ts` (createChatStream, isAffirmative, summaryWasAsked), `order-from-chat.ts` (quoteOrderFromChat, createOrderFromChat, priceOrder), Database (`products`, `orders`, `customers`).
- **Trình tự tương tác:**
  1. Khách hàng cuối → AI (qua `/api/chat`): "Ừ đặt luôn đi" (câu đồng ý).
  2. AI → Groq API: sinh tool-call `create_order({customer_name, customer_phone, items})`.
  3. Groq API → chat.ts: trả `tool_calls` (gom qua các chunk streaming).
  4. chat.ts → chat.ts: `isAffirmative(lastUserText)` + `summaryWasAsked(recentMessages)`.
  5. [đủ điều kiện] chat.ts → order-from-chat.ts: `createOrderFromChat(shopId, args)`.
  6. order-from-chat.ts → Database: SELECT products WHERE id IN (...) AND shop_id=? (lấy giá/tồn kho thật).
  7. order-from-chat.ts → order-from-chat.ts: `priceOrder()` tính tổng tiền, kiểm tồn kho.
  8. order-from-chat.ts → Database: INSERT INTO orders.
  9. order-from-chat.ts → Database: UPDATE products SET stock = stock - qty (trừ kho).
  10. order-from-chat.ts → Database: UPSERT customers theo `phone` (tăng total_orders, total_spent).
  11. order-from-chat.ts → chat.ts: {success:true, order_code, amount}.
  12. [chưa đủ điều kiện] chat.ts → order-from-chat.ts: `quoteOrderFromChat(shopId, args)` (chỉ tính giá, không ghi DB) → trả `needs_confirmation`/`needs_customer_info`.
  13. chat.ts → Groq API: gửi tiếp `tool` message chứa `result` để AI viết câu trả lời cuối (lượt gọi thứ 2, `tool_choice:"none"`).
  14. Groq API → chat.ts → API `/api/chat` → Khách hàng cuối: câu trả lời cuối (SSE), kèm mã đơn nếu đã tạo.

---

## UC-20: Xem/lọc danh sách khách hàng

- **Tác nhân chính:** Chủ cửa hàng
- **Luồng sự kiện chính:**
  1. Mở trang "Khách hàng", lọc theo phân loại (`Tất cả`/`Mới`/`Thường xuyên`/`VIP`) và/hoặc tìm theo tên/SĐT.
  2. Frontend gọi `GET /api/customers?shop=&search=&tag=`.
  3. Server xác thực + `assertShopOwner`, escape chuỗi tìm kiếm.
  4. Trả danh sách khách hàng khớp điều kiện.
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `GET /api/customers`, Database.
- **Trình tự tương tác:** (tương tự UC-18, thay bảng `conversations` bằng `customers`, filter theo `tag` thay vì `status`.)

---

## UC-21: Đổi phân loại khách hàng

- **Tác nhân chính:** Chủ cửa hàng
- **Điều kiện tiên quyết:** Khách hàng thuộc cửa hàng của chủ tài khoản đang đăng nhập.
- **Luồng sự kiện chính:**
  1. Ở trang Khách hàng, chọn khách, đổi phân loại (`Mới`/`Thường xuyên`/`VIP`) qua dropdown.
  2. Frontend gọi `PATCH /api/customers/[id]` với `{tag}`.
  3. Server xác thực JWT.
  4. Kiểm tra `tag` nằm trong danh sách hợp lệ.
  5. Tra `shop_id` của khách hàng, kiểm `assertShopOwner(userId, shop_id)`.
  6. UPDATE `customers.tag`.
- **Luồng ngoại lệ:**
  - A1: Chưa đăng nhập → 401.
  - A2: `tag` không hợp lệ → 400.
  - A3: Không tìm thấy khách hàng → 404.
  - A4: Khách hàng không thuộc cửa hàng của mình → 403.
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `PATCH /api/customers/[id]`, `shops.ts` (assertShopOwner), Database (`customers`).
- **Trình tự tương tác:**
  1. Chủ cửa hàng → Frontend: chọn tag mới cho 1 khách hàng.
  2. Frontend → API `PATCH /api/customers/[id]`: {tag}.
  3. API → auth: `verifyToken`.
  4. API → API: kiểm `tag` hợp lệ.
  5. API → Database: SELECT customers WHERE id=? → lấy `shop_id`.
  6. API → shops.ts: `assertShopOwner(userId, shop_id)`.
  7. [không có quyền] API → Frontend: 403.
  8. [có quyền] API → Database: UPDATE customers SET tag=?.
  9. API → Frontend: 200 {customer}.

---

## UC-22: Xem/lọc danh sách đơn hàng

- **Tác nhân chính:** Chủ cửa hàng
- **Luồng sự kiện chính:**
  1. Mở trang "Đơn hàng", lọc theo trạng thái (`pending`/`shipping`/`completed`/`cancelled`/`all`) và/hoặc tìm theo tên khách/mã đơn.
  2. Frontend gọi `GET /api/orders?shop=&search=&status=`.
  3. Server xác thực + `assertShopOwner`, escape chuỗi tìm kiếm.
  4. Trả danh sách đơn hàng khớp điều kiện, sắp theo `created_at` giảm dần.
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `GET /api/orders`, Database (`orders`).
- **Trình tự tương tác:** (tương tự UC-18/UC-20, filter theo `status` + tìm theo `customer_name`/`order_code`.)

---

## UC-23: Đổi trạng thái đơn hàng

- **Tác nhân chính:** Chủ cửa hàng
- **Luồng sự kiện chính:**
  1. Ở trang Đơn hàng, chọn 1 đơn, đổi trạng thái qua dropdown (`pending` → `shipping` → `completed`, hoặc `cancelled`).
  2. Frontend gọi `PATCH /api/orders/[id]` với `{status}`.
  3. Server xác thực JWT, kiểm `status` hợp lệ.
  4. Tra `shop_id` của đơn hàng, kiểm `assertShopOwner`.
  5. UPDATE `orders.status`.
- **Luồng ngoại lệ:** Tương tự UC-21 (401/400/404/403).
- **Hậu điều kiện:** Trạng thái đơn thay đổi — ảnh hưởng số liệu Báo cáo (UC-24: đơn `completed` mới tính vào doanh thu).
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `PATCH /api/orders/[id]`, `shops.ts`, Database (`orders`).
- **Trình tự tương tác:** (tương tự UC-21, thay `customers`/`tag` bằng `orders`/`status`.)

---

## UC-24: Xem báo cáo/thống kê

- **Tác nhân chính:** Chủ cửa hàng
- **Luồng sự kiện chính:**
  1. Mở trang chủ Dashboard (Tổng quan) hoặc trang "Báo cáo".
  2. Frontend gọi `GET /api/stats?shop=...`.
  3. Server xác thực + `assertShopOwner`.
  4. Server truy vấn song song (`Promise.all`): hội thoại 60 ngày gần nhất, đơn hàng, sản phẩm, khách hàng, tổng số hội thoại, số hội thoại đã xử lý (`resolved`), 5 hội thoại gần nhất.
  5. Server tính toán tại chỗ (không lưu bảng riêng): chuỗi 30 ngày (hội thoại/tin nhắn theo ngày), phân bố theo giờ trong hôm nay, KPI doanh thu/đơn thành công/tin nhắn/hội thoại kèm % tăng trưởng so tháng trước, tỷ lệ chốt đơn, tỷ lệ xử lý hội thoại, danh sách việc cần xử lý (hội thoại chờ, khách mới, sản phẩm thiếu giá/mô tả).
  6. Trả toàn bộ số liệu về Frontend để vẽ biểu đồ SVG (đường xu hướng, cột theo giờ, vòng tỷ lệ).
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `GET /api/stats`, Database (`conversations`, `orders`, `products`, `customers`).
- **Trình tự tương tác:**
  1. Frontend → API `GET /api/stats?shop=...`.
  2. API → shops.ts: `assertShopOwner`.
  3. API → Database: 7 truy vấn song song (conversations/orders/products/customers/đếm...).
  4. API → API: tính KPI, chuỗi ngày, giờ cao điểm, tỷ lệ chốt đơn.
  5. API → Frontend: 200 {kpis, daily, hourly, conversion, tasks, recent_orders, recent_conversations}.
  6. Frontend → Chủ cửa hàng: vẽ biểu đồ + bảng số liệu.

---

## UC-25: Xem & đổi gói dịch vụ

- **Tác nhân chính:** Chủ cửa hàng
- **Luồng sự kiện chính (xem gói + usage):**
  1. Mở trang "Gói dịch vụ".
  2. Frontend gọi `GET /api/plan` (gói hiện tại của tài khoản) và `GET /api/usage?shop=...` (số tin nhắn AI đã dùng trong tháng / hạn mức).
  3. Server trả gói hiện tại (`free`/`pro`) + toàn bộ danh sách gói; và {used, limit, plan} cho hạn mức.
  4. Frontend hiển thị thanh usage + nút nâng/hạ gói.
- **Luồng sự kiện chính (đổi gói):**
  5. Chủ cửa hàng bấm "Nâng cấp lên Pro" (hoặc hạ về Free).
  6. Frontend gọi `PATCH /api/plan` {plan}.
  7. Server xác thực, kiểm `plan` ∈ {free, pro}.
  8. UPDATE `users.plan` — **đây là thao tác MÔ PHỎNG**, chưa qua cổng thanh toán thật (ngoài phạm vi chuyên đề).
- **Đối tượng tham gia:** Chủ cửa hàng, Frontend, `GET/PATCH /api/plan`, `GET /api/usage`, `usage.ts` (PLANS, getUsage, getPlanOfShopOwner, currentMonth), Database (`users`, `ai_usage`).
- **Trình tự tương tác:**
  1. Frontend → API `GET /api/plan` → API → Database: SELECT users.plan → API → Frontend: {current, plans}.
  2. Frontend → API `GET /api/usage?shop=` → API → usage.ts: `getUsage`, `getPlanOfShopOwner` → Database: SELECT ai_usage → API → Frontend: {used, limit, plan}.
  3. Chủ cửa hàng → Frontend: bấm đổi gói.
  4. Frontend → API `PATCH /api/plan`: {plan}.
  5. API → Database: UPDATE users SET plan=?.
  6. API → Frontend: 200 {success, plan}.

---

## UC-26: Seed dữ liệu mẫu (demo)

- **Tác nhân chính:** Chủ cửa hàng
- **Mô tả:** Nạp nhanh dữ liệu mẫu TechShop (sản phẩm, khách hàng, đơn hàng) để trình diễn, thay vì tự nhập tay.
- **Luồng sự kiện chính:**
  1. Chủ cửa hàng gọi (thủ công hoặc qua nút demo) `POST /api/seed`.
  2. Server xác thực JWT.
  3. Server `getOrCreateShops(userId)` — lấy cửa hàng mặc định (tạo nếu chưa có, chỉ dùng cho mục đích migrate/demo, không phải luồng đăng ký thường).
  4. Upsert danh sách sản phẩm mẫu (`DEFAULT_PRODUCTS`) vào `products`.
  5. Insert 7 khách hàng mẫu vào `customers`.
  6. Upsert 6 đơn hàng mẫu vào `orders`.
  7. Trả kết quả từng bước (số dòng đã seed / lỗi nếu có).
- **Đối tượng tham gia:** Chủ cửa hàng, `POST /api/seed`, `shops.ts` (getOrCreateShops), Database (`products`, `customers`, `orders`).
- **Trình tự tương tác:**
  1. Chủ cửa hàng → API `POST /api/seed` (đã đăng nhập).
  2. API → shops.ts: `getOrCreateShops(userId)`.
  3. API → Database: UPSERT products (DEFAULT_PRODUCTS).
  4. API → Database: INSERT customers (7 bản ghi mẫu).
  5. API → Database: UPSERT orders (6 bản ghi mẫu, onConflict order_code).
  6. API → Chủ cửa hàng: 200 {success, results}.

---

## UC-27: Đồng bộ danh mục sản phẩm qua API v1

- **Tác nhân chính:** Hệ thống doanh nghiệp (backend bên ngoài)
- **Điều kiện tiên quyết:** Có khóa bí mật `chatai_sk_...` của cửa hàng.
- **Luồng sự kiện chính:**
  1. Hệ thống doanh nghiệp gửi `POST /api/v1/products` với header `Authorization: Bearer chatai_sk_...` và body `{products:[...]}` (tối đa 100 sản phẩm/lần).
  2. Server `authenticateSecretKey(request)` → xác định `shop_id` gắn với khóa; từ chối nếu là khóa `pk_` hoặc không hợp lệ.
  3. Server kiểm rate limit 60 request/phút/`shop_id`.
  4. Server validate từng sản phẩm: bắt buộc `id`, `name`, `category`, `price` (số ≥ 0).
  5. Server ép toàn bộ dòng về đúng `shop_id` của khóa (chặn ghi chéo sang cửa hàng khác dù client cố truyền `shop_id` khác).
  6. UPSERT vào `products` theo `id` (đồng bộ lặp lại không tạo trùng).
  7. Trả số lượng sản phẩm đã đồng bộ.
- **Luồng ngoại lệ:**
  - A1: Khóa bí mật sai/không hợp lệ → 401.
  - A2: Vượt rate limit → 429.
  - A3: Body sai định dạng hoặc >100 sản phẩm → 400.
  - A4: Thiếu trường bắt buộc ở 1 sản phẩm bất kỳ → 400, trả về sản phẩm lỗi.
- **Đối tượng tham gia:** Hệ thống doanh nghiệp, `POST /api/v1/products`, `authenticateSecretKey`, Database (`products`).
- **Trình tự tương tác:**
  1. Hệ thống doanh nghiệp → API `POST /api/v1/products`: Bearer sk_..., {products:[...]}.
  2. API → api-keys.ts: `authenticateSecretKey(request)` → Database: tra `api_keys` theo `key_full`.
  3. [không hợp lệ] API → Hệ thống doanh nghiệp: 401.
  4. [hợp lệ] API → rate-limit: kiểm 60/phút theo shopId.
  5. API → API: validate từng sản phẩm.
  6. API → Database: UPSERT products (onConflict id), ép `shop_id`.
  7. API → Hệ thống doanh nghiệp: 200 {success, synced}.

---

## UC-28: Xuất hội thoại qua API v1

- **Tác nhân chính:** Hệ thống doanh nghiệp (CRM riêng)
- **Điều kiện tiên quyết:** Có khóa bí mật `chatai_sk_...` của cửa hàng.
- **Luồng sự kiện chính:**
  1. Hệ thống doanh nghiệp gửi `GET /api/v1/conversations?status=&limit=` kèm `Authorization: Bearer chatai_sk_...`.
  2. Server `authenticateSecretKey` xác định `shop_id`.
  3. Server kiểm rate limit 60 request/phút.
  4. Server truy vấn `conversations` theo `shop_id` (lọc `status` nếu có), giới hạn `limit` (mặc định 50, tối đa 200), sắp theo `updated_at` giảm dần.
  5. Trả danh sách hội thoại để hệ thống doanh nghiệp đổ về CRM riêng của họ.
- **Luồng ngoại lệ:** Khóa sai → 401; vượt rate limit → 429.
- **Đối tượng tham gia:** Hệ thống doanh nghiệp, `GET /api/v1/conversations`, `authenticateSecretKey`, Database (`conversations`).
- **Trình tự tương tác:**
  1. Hệ thống doanh nghiệp → API `GET /api/v1/conversations?status=&limit=`: Bearer sk_...
  2. API → api-keys.ts: `authenticateSecretKey`.
  3. API → rate-limit: kiểm 60/phút.
  4. API → Database: SELECT conversations WHERE shop_id=? [AND status=?] ORDER BY updated_at DESC LIMIT ?.
  5. API → Hệ thống doanh nghiệp: 200 {data}.

---

## Ghi chú khi vẽ Activity Diagram

- Mỗi UC ở trên đã viết luồng chính dạng **các bước tuần tự có đánh số** — chuyển thẳng thành các activity node nối tiếp.
- Các mục "Luồng ngoại lệ" (A1, A2...) là các **decision node (rẽ nhánh)** gắn vào đúng bước được ghi trong ngoặc, dẫn tới một activity/end node riêng (thường là "trả lỗi Y" rồi kết thúc).
- Với UC có 2 nhánh chính rõ rệt (VD: UC-19 "đủ điều kiện" vs "chưa đủ điều kiện"), nên vẽ 1 decision node ngay sau bước server kiểm tra, tách 2 luồng song song rồi hội tụ lại ở bước cuối (gửi phản hồi).

## Ghi chú khi vẽ Sequence Diagram

- Cột dọc (lifeline) nên theo đúng thứ tự xuất hiện trong "Đối tượng tham gia": Tác nhân ngoài cùng bên trái → Frontend/Giao diện → API Route (Controller) → Service (nghiệp vụ) → Database/Groq API ngoài cùng bên phải.
- Các API route trong dự án này **không tách Controller/Service riêng file** cho mọi trường hợp (nhiều route gọi thẳng `supabaseAdmin`) — nếu muốn sequence "chuẩn 3 lớp" (Controller → Service → Repository), có thể gộp "API Route" đóng vai Controller kiêm Service, và "Database" đóng vai Repository, vẫn đúng bản chất.
- Các bước có `[điều kiện]` trong ngoặc vuông ở "Trình tự tương tác" là **alt/opt fragment** trong sequence diagram (PlantUML: `alt ... else ... end`).
