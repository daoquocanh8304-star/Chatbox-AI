const products = [
  { icon: "💻", name: "ASUS VivoBook 15 i5", price: "12.990.000đ", badge: "Giảm 19%" },
  { icon: "🍎", name: "MacBook Air M2 8GB", price: "28.990.000đ", badge: null },
  { icon: "📱", name: "iPhone 15 Pro Max 256GB", price: "31.990.000đ", badge: null },
  { icon: "📲", name: "Xiaomi Redmi Note 13 Pro", price: "7.490.000đ", badge: "Hot Deal" },
];

const features = [
  { ic: "🚚", t: "Miễn phí vận chuyển", d: "Đơn từ 500.000đ" },
  { ic: "🔄", t: "Đổi trả 7 ngày", d: "Không cần lý do" },
  { ic: "💳", t: "Trả góp 0% lãi suất", d: "6 - 12 tháng" },
];

export default function Home() {
  return (
    <>
      <div className="banner">
        🌐 Đây là <strong>website doanh nghiệp mô phỏng</strong> (Next.js, chạy cổng 4000) — đã nhúng ChatAI qua <code>&lt;script&gt;</code> giống hệt khách hàng thật
      </div>

      <header>
        <div className="nav">
          <div className="brand">
            <h1>TechShop Vietnam</h1>
            <p>Điện tử chính hãng</p>
          </div>
          <nav className="nav-links">
            <a href="#">Laptop</a>
            <a href="#">Điện thoại</a>
            <a href="#">Phụ kiện</a>
            <a href="/quan-tri">Quản trị</a>
          </nav>
          <span className="hotline">Hotline: 1800-9999</span>
        </div>
      </header>

      <main>
        <div className="hero">
          <h2>Siêu Sale Tháng 6</h2>
          <p>Giảm đến 21% laptop, điện thoại và phụ kiện</p>
          <button>Mua ngay</button>
        </div>

        <div className="section-head">
          <h3>Sản phẩm nổi bật</h3>
          <a href="#">Xem tất cả →</a>
        </div>
        <div className="grid">
          {products.map((p) => (
            <div className="card" key={p.name}>
              <div className="thumb">{p.icon}</div>
              <div className="body">
                {p.badge && <span className="badge">{p.badge}</span>}
                <h4>{p.name}</h4>
                <p className="price">{p.price}</p>
                <button>Mua ngay</button>
              </div>
            </div>
          ))}
        </div>

        <div className="features">
          {features.map((f) => (
            <div className="feature" key={f.t}>
              <span className="ic">{f.ic}</span>
              <div>
                <p className="t">{f.t}</p>
                <p className="d">{f.d}</p>
              </div>
            </div>
          ))}
        </div>
      </main>

      <footer>
        © 2026 TechShop Vietnam · Website mô phỏng để test ChatAI Platform
      </footer>
    </>
  );
}
