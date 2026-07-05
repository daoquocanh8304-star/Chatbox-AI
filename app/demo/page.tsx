import Link from "next/link";

export default function DemoPage() {
  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      {/* Demo banner */}
      <div className="bg-blue-600 text-white text-center py-2.5 text-sm font-medium">
         Đây là trang demo — minh hoạ chatbot AI được nhúng vào website doanh nghiệp
        <Link href="/dashboard" className="underline ml-2 hover:text-blue-200">
          Vào dashboard cấu hình →
        </Link>
      </div>

      {/* Simulated business website header */}
      <header className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">TechShop Vietnam</h1>
            <p className="text-gray-400 text-xs">Điện tử chính hãng</p>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm text-gray-600">
            <a href="#" className="hover:text-gray-900">Laptop</a>
            <a href="#" className="hover:text-gray-900">Điện thoại</a>
            <a href="#" className="hover:text-gray-900">Phụ kiện</a>
          </div>
          <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1.5 rounded-full">
            Hotline: 1800-9999
          </span>
        </div>
      </header>

      {/* Simulated business website content */}
      <main className="max-w-6xl mx-auto px-6 py-10">
        {/* Hero */}
        <div className="bg-gradient-to-r from-blue-700 to-indigo-700 rounded-2xl text-white p-10 mb-10 text-center">
          <h2 className="text-3xl font-bold mb-3">Siêu Sale Tháng 5</h2>
          <p className="text-blue-200 mb-6">Giảm đến 21% laptop, điện thoại và phụ kiện</p>
          <button className="bg-white text-blue-700 font-semibold px-6 py-2.5 rounded-full text-sm hover:bg-blue-50 transition-colors">
            Mua ngay
          </button>
        </div>

        {/* Products */}
        <div className="mb-8 flex items-center justify-between">
          <h3 className="text-xl font-bold text-gray-900">Sản phẩm nổi bật</h3>
          <a href="#" className="text-blue-600 text-sm hover:underline">Xem tất cả →</a>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
          {products.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
              <div className="h-40 bg-gray-50 flex items-center justify-center text-5xl">{p.icon}</div>
              <div className="p-4">
                {p.badge && (
                  <span className="text-xs bg-red-100 text-red-600 font-semibold px-2 py-0.5 rounded-full mb-2 inline-block">
                    {p.badge}
                  </span>
                )}
                <h4 className="text-sm font-semibold text-gray-900 mb-1 line-clamp-2">{p.name}</h4>
                <p className="text-blue-700 font-bold text-sm mb-3">{p.price}</p>
                <button className="w-full bg-blue-600 text-white py-2 rounded-lg text-xs font-medium hover:bg-blue-700 transition-colors">
                  Mua ngay
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Info sections */}
        <div className="grid md:grid-cols-3 gap-4 mb-10">
          {[
            { icon: "🚚", title: "Miễn phí vận chuyển", desc: "Đơn từ 500.000đ" },
            { icon: "🔄", title: "Đổi trả 7 ngày", desc: "Không cần lý do" },
            { icon: "💳", title: "Trả góp 0% lãi suất", desc: "6 - 12 tháng" },
          ].map((item) => (
            <div key={item.title} className="bg-white rounded-xl border border-gray-100 p-5 flex items-center gap-4">
              <span className="text-3xl">{item.icon}</span>
              <div>
                <p className="font-semibold text-gray-900 text-sm">{item.title}</p>
                <p className="text-gray-500 text-xs">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Simulated footer */}
      <footer className="bg-gray-900 text-gray-400 text-center py-6 text-xs">
        © 2026 TechShop Vietnam · Trang demo được tạo bởi ChatAI Platform
      </footer>
    </div>
  );
}

const products = [
  { id: 1, icon: "💻", name: "ASUS VivoBook 15 i5", price: "12.990.000đ", badge: "Giảm 19%" },
  { id: 2, icon: "🍎", name: "MacBook Air M2 8GB", price: "28.990.000đ", badge: null },
  { id: 3, icon: "📱", name: "iPhone 15 Pro Max 256GB", price: "31.990.000đ", badge: null },
  { id: 4, icon: "📲", name: "Xiaomi Redmi Note 13 Pro", price: "7.490.000đ", badge: "Hot Deal" },
];
