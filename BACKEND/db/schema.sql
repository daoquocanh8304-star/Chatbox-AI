-- ============================================================
-- Chạy file này trong Supabase SQL Editor (1 lần duy nhất)
-- ============================================================

-- 1. Bảng sản phẩm
CREATE TABLE IF NOT EXISTS products (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  category    TEXT NOT NULL,
  price       BIGINT NOT NULL,
  original_price BIGINT,
  discount    TEXT,
  description TEXT,
  stock       INTEGER DEFAULT 0,
  warranty    TEXT,
  specs       JSONB DEFAULT '{}',
  tags        TEXT[] DEFAULT '{}',
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Bảng khách hàng
CREATE TABLE IF NOT EXISTS customers (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name         TEXT NOT NULL,
  phone        TEXT,
  email        TEXT,
  tag          TEXT DEFAULT 'Mới',
  total_orders INTEGER DEFAULT 0,
  total_spent  BIGINT DEFAULT 0,
  last_order_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Bảng hội thoại (chat log từ widget)
CREATE TABLE IF NOT EXISTS conversations (
  id             UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id        TEXT,                       -- doanh nghiệp sở hữu hội thoại (NULL = demo/ẩn danh)
  customer_name  TEXT DEFAULT 'Khách ẩn danh',
  customer_phone TEXT,
  channel        TEXT DEFAULT 'website',
  status         TEXT DEFAULT 'pending',
  messages       JSONB DEFAULT '[]',
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

-- Nếu bảng conversations đã tồn tại từ trước thì thêm cột user_id (idempotent)
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS user_id TEXT;
CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);

-- 4. Bảng đơn hàng
CREATE TABLE IF NOT EXISTS orders (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_code    TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  items         TEXT NOT NULL,
  amount        BIGINT NOT NULL,
  status        TEXT DEFAULT 'pending',
  channel       TEXT DEFAULT 'website',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Bảng cấu hình AI Agent (mỗi user một cấu hình)
CREATE TABLE IF NOT EXISTS ai_config (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     TEXT NOT NULL UNIQUE,
  agent_name  TEXT DEFAULT 'AI Assistant',
  greeting    TEXT DEFAULT 'Xin chào! Tôi có thể giúp gì cho bạn? 😊',
  situation   TEXT DEFAULT '',
  style       TEXT DEFAULT '',
  language    TEXT DEFAULT 'vi',
  tone        TEXT DEFAULT 'friendly',
  advanced    TEXT DEFAULT '',
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Bảng API Keys (doanh nghiệp tạo key để nhúng chatbot / gọi API)
--    type = 'publishable' (chatai_pk_..., công khai, nhúng vào widget)
--         | 'secret'      (chatai_sk_..., bí mật, gọi API server-to-server)
CREATE TABLE IF NOT EXISTS api_keys (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      TEXT NOT NULL,
  name         TEXT NOT NULL,
  type         TEXT NOT NULL DEFAULT 'secret',
  key_full     TEXT NOT NULL UNIQUE,
  key_display  TEXT NOT NULL,
  is_active    BOOLEAN DEFAULT true,
  last_used_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Nếu bảng api_keys đã tồn tại từ trước thì thêm cột type (idempotent)
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS type TEXT NOT NULL DEFAULT 'secret';

-- 7. Bảng cửa hàng (mỗi tài khoản doanh nghiệp quản lý nhiều cửa hàng)
--    Mỗi cửa hàng = 1 chatbot riêng: khóa nhúng riêng + cấu hình AI riêng + hội thoại riêng
CREATE TABLE IF NOT EXISTS shops (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_shops_user_id ON shops(user_id);

-- Gắn shop_id vào các bảng để tách theo từng cửa hàng (idempotent)
ALTER TABLE ai_config     ADD COLUMN IF NOT EXISTS shop_id UUID;
ALTER TABLE api_keys      ADD COLUMN IF NOT EXISTS shop_id UUID;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS shop_id UUID;

-- ai_config: chuyển từ "mỗi user 1 cấu hình" → "mỗi cửa hàng 1 cấu hình"
ALTER TABLE ai_config DROP CONSTRAINT IF EXISTS ai_config_user_id_key;
CREATE UNIQUE INDEX IF NOT EXISTS ai_config_shop_id_key ON ai_config(shop_id);

CREATE INDEX IF NOT EXISTS idx_api_keys_shop_id ON api_keys(shop_id);
CREATE INDEX IF NOT EXISTS idx_conversations_shop_id ON conversations(shop_id);

-- products: gắn shop_id để mỗi cửa hàng có danh mục riêng (AI đọc theo từng shop)
ALTER TABLE products ADD COLUMN IF NOT EXISTS shop_id UUID;
CREATE INDEX IF NOT EXISTS idx_products_shop_id ON products(shop_id);

-- customers & orders: cũng tách theo cửa hàng (mỗi shop có khách/đơn riêng)
ALTER TABLE customers ADD COLUMN IF NOT EXISTS shop_id UUID;
ALTER TABLE orders    ADD COLUMN IF NOT EXISTS shop_id UUID;
CREATE INDEX IF NOT EXISTS idx_customers_shop_id ON customers(shop_id);
CREATE INDEX IF NOT EXISTS idx_orders_shop_id ON orders(shop_id);

-- 8. Bảng cài đặt/kiến thức cửa hàng (mỗi cửa hàng 1 dòng)
--    Đây là nguồn AI đọc để trả lời: thông tin cửa hàng + chính sách + KM + FAQ.
--    Trước đây nằm trong file tĩnh store-data.json → nay chuyển hẳn vào DB.
CREATE TABLE IF NOT EXISTS shop_settings (
  shop_id            UUID PRIMARY KEY,
  store_name         TEXT DEFAULT '',
  description        TEXT DEFAULT '',
  hotline            TEXT DEFAULT '',
  email              TEXT DEFAULT '',
  address            TEXT DEFAULT '',
  working_hours      TEXT DEFAULT '',
  policy_return      TEXT DEFAULT '',
  policy_warranty    TEXT DEFAULT '',
  policy_shipping    TEXT DEFAULT '',
  policy_payment     TEXT DEFAULT '',
  policy_installment TEXT DEFAULT '',
  promotions         JSONB DEFAULT '[]'::jsonb,   -- [{code, description, min_order, expiry}]
  faq                JSONB DEFAULT '[]'::jsonb,    -- [{question, answer}]
  updated_at         TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Gói dịch vụ (SaaS plan) + đo lường mức sử dụng
--    users.plan: 'free' | 'pro' — gói gắn với TÀI KHOẢN.
--    ai_usage: đếm số tin nhắn AI mỗi CỬA HÀNG theo tháng ('YYYY-MM') để
--    áp hạn mức theo gói (Free 100 tin/tháng, Pro 5000 tin/tháng).
ALTER TABLE users ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'free';

-- 9b. Hồ sơ doanh nghiệp (chủ tài khoản): bổ sung thông tin liên hệ cho users.
--     Chỉnh sửa tại trang /dashboard/ho-so (mở từ menu avatar, không nằm ở sidebar).
ALTER TABLE users ADD COLUMN IF NOT EXISTS company TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone   TEXT DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT DEFAULT '';
-- Ảnh đại diện: lưu data-URL JPEG 256x256 đã crop phía client (~30-50KB)
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar  TEXT DEFAULT '';

CREATE TABLE IF NOT EXISTS ai_usage (
  shop_id    UUID NOT NULL,
  month      TEXT NOT NULL,               -- 'YYYY-MM'
  messages   INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (shop_id, month)
);

-- ============================================================
-- ROW LEVEL SECURITY
-- Toàn bộ app truy cập DB qua server (API routes) bằng SERVICE ROLE key,
-- mà service role BYPASS RLS. Vì vậy: bật RLS trên MỌI bảng và KHÔNG tạo
-- policy nào → anon/public key bị chặn sạch, app vẫn chạy bình thường.
-- ============================================================
ALTER TABLE products      ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers     ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders        ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_config     ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys      ENABLE ROW LEVEL SECURITY;
ALTER TABLE shops         ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_usage      ENABLE ROW LEVEL SECURITY;

-- Gỡ policy anon cũ nếu còn (widget lưu hội thoại qua API route service-role,
-- KHÔNG dùng anon key — để policy này là lỗ hổng: ai có anon key đọc được hết).
DROP POLICY IF EXISTS "anon_conversations" ON conversations;
