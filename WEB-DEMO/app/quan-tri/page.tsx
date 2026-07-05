import { redirect } from "next/navigation";

/**
 * TRANG QUẢN TRỊ TECHSHOP — mô phỏng BACKEND doanh nghiệp tích hợp ChatAI qua API v1.
 *
 * Toàn bộ trang này render PHÍA SERVER (server component + server action):
 * khóa bí mật CHATAI_SECRET_KEY đọc từ WEB-DEMO/.env, KHÔNG có tiền tố
 * NEXT_PUBLIC_ nên không bao giờ bị đưa ra trình duyệt — đúng cách một
 * doanh nghiệp thật giữ khóa sk_.
 *
 *  - Bảng hội thoại  ← GET  /api/v1/conversations (kéo về "CRM" của TechShop)
 *  - Nút đồng bộ kho → POST /api/v1/products      (đẩy catalog sang ChatAI)
 */

const PLATFORM = process.env.CHATAI_PLATFORM_URL || "http://localhost:3001";
const SECRET_KEY = process.env.CHATAI_SECRET_KEY || "";

export const dynamic = "force-dynamic";

interface Conv {
  id: string;
  customer_name: string;
  status: string;
  channel: string;
  updated_at: string;
  messages: { role: string; content: string }[];
}

// "Kho hàng nội bộ" của TechShop — thực tế sẽ đọc từ phần mềm quản kho của họ
const WAREHOUSE_CATALOG = [
  { id: "WEB-SYNC01", name: "Robot hút bụi TechShop X1", category: "Gia dụng thông minh", price: 5990000, stock: 12, warranty: "12 tháng" },
  { id: "WEB-SYNC02", name: "Camera an ninh TechShop Cam360", category: "Gia dụng thông minh", price: 1290000, stock: 30, warranty: "24 tháng" },
];

/** Đẩy một danh sách sản phẩm sang ChatAI, tự chia lô 100 SP/lần (giới hạn API v1). */
async function pushToChatAI(items: unknown[]): Promise<{ total: number; error: string | null }> {
  let total = 0;
  for (let i = 0; i < items.length; i += 100) {
    const res = await fetch(`${PLATFORM}/api/v1/products`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.CHATAI_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ products: items.slice(i, i + 100) }),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { total, error: String(data.error ?? `HTTP ${res.status}`) };
    total += data.synced ?? 0;
  }
  return { total, error: null };
}

async function syncProducts() {
  "use server";
  const { total, error } = await pushToChatAI(WAREHOUSE_CATALOG);
  redirect(error ? `/quan-tri?error=${encodeURIComponent(error)}` : `/quan-tri?synced=${total}`);
}

/**
 * Parser CSV đơn giản: dòng đầu là header (id,name,category,price,stock,...).
 * Chịu được 2 "bẫy" khi xuất từ Excel: BOM ẩn đầu file (CSV UTF-8) và
 * dấu phân tách chấm phẩy `;` (Excel bản tiếng Việt).
 */
function parseCsv(text: string): Record<string, unknown>[] {
  const clean = text.replace(/^﻿/, ""); // bỏ BOM Excel chèn vào
  const lines = clean.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  // Excel VN thường xuất ';' — chọn dấu nào xuất hiện nhiều hơn ở dòng header
  const sep = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  const headers = lines[0].split(sep).map((h) => h.trim().toLowerCase());
  return lines.slice(1).map((line) => {
    const cells = line.split(sep);
    const row: Record<string, unknown> = {};
    headers.forEach((h, i) => {
      const v = (cells[i] ?? "").trim();
      row[h] = ["price", "original_price", "stock"].includes(h) ? Number(v) || 0 : v;
    });
    return row;
  });
}

async function importWarehouseFile(formData: FormData) {
  "use server";
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) redirect(`/quan-tri?error=${encodeURIComponent("Chưa chọn file")}`);

  const text = await file!.text();
  let items: unknown[] = [];
  let parseError: string | null = null;
  try {
    if (file!.name.toLowerCase().endsWith(".csv")) {
      items = parseCsv(text);
    } else {
      const parsed = JSON.parse(text);
      items = Array.isArray(parsed) ? parsed : (parsed as { products?: unknown[] }).products ?? [];
    }
  } catch {
    parseError = "File không đúng định dạng JSON/CSV";
  }
  if (parseError) redirect(`/quan-tri?error=${encodeURIComponent(parseError)}`);
  if (!items.length) redirect(`/quan-tri?error=${encodeURIComponent("File không có sản phẩm nào")}`);

  const { total, error } = await pushToChatAI(items);
  redirect(error ? `/quan-tri?error=${encodeURIComponent(`${error} (đã đồng bộ được ${total} SP trước khi lỗi)`)}` : `/quan-tri?synced=${total}`);
}

async function fetchConversations(): Promise<{ convs: Conv[]; error: string | null }> {
  try {
    const res = await fetch(`${PLATFORM}/api/v1/conversations?limit=10`, {
      headers: { Authorization: `Bearer ${SECRET_KEY}` },
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { convs: [], error: data.error ?? `HTTP ${res.status}` };
    return { convs: data.data ?? [], error: null };
  } catch {
    return { convs: [], error: "Không kết nối được nền tảng ChatAI (app cổng 3001 có đang chạy không?)" };
  }
}

const STATUS_LABEL: Record<string, string> = {
  pending: "⏳ Chờ xử lý",
  handoff: "🙋 Nhân viên xử lý",
  resolved: "✅ Đã giải quyết",
};

export default async function QuanTri({
  searchParams,
}: {
  searchParams: Promise<{ synced?: string; error?: string }>;
}) {
  const params = await searchParams;
  const hasKey = !!SECRET_KEY;
  const { convs, error } = hasKey ? await fetchConversations() : { convs: [], error: null };

  return (
    <>
      <style>{`
        .qt-wrap { max-width: 960px; margin: 0 auto; padding: 24px 16px 60px; }
        .qt-note { background:#eff6ff; border:1px solid #bfdbfe; color:#1e40af; border-radius:12px; padding:12px 16px; font-size:13px; margin-bottom:20px; line-height:1.6; }
        .qt-card { background:#fff; border:1px solid #e5e7eb; border-radius:14px; padding:20px; margin-bottom:20px; }
        .qt-card h3 { margin:0 0 4px; font-size:16px; }
        .qt-card .sub { color:#6b7280; font-size:12px; margin-bottom:14px; }
        .qt-table { width:100%; border-collapse:collapse; font-size:13px; }
        .qt-table th { text-align:left; color:#6b7280; font-weight:600; padding:8px 10px; border-bottom:1px solid #e5e7eb; font-size:11px; text-transform:uppercase; }
        .qt-table td { padding:10px; border-bottom:1px solid #f3f4f6; vertical-align:top; }
        .qt-msg { color:#6b7280; max-width:380px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .qt-btn { background:#2563eb; color:#fff; border:none; padding:10px 18px; border-radius:10px; font-size:14px; font-weight:600; cursor:pointer; }
        .qt-btn:hover { background:#1d4ed8; }
        .qt-ok { background:#f0fdf4; border:1px solid #bbf7d0; color:#166534; border-radius:10px; padding:10px 14px; font-size:13px; margin-bottom:14px; }
        .qt-err { background:#fef2f2; border:1px solid #fecaca; color:#991b1b; border-radius:10px; padding:10px 14px; font-size:13px; margin-bottom:14px; }
        .qt-kho { display:flex; gap:12px; flex-wrap:wrap; margin:10px 0 16px; }
        .qt-sp { border:1px dashed #d1d5db; border-radius:10px; padding:10px 14px; font-size:12px; color:#374151; }
      `}</style>

      <div className="banner">
        🔐 Trang <strong>backend doanh nghiệp</strong> (server-side) — dùng khóa bí mật <code>chatai_sk_</code> gọi API v1 của ChatAI. Khóa nằm trong .env server, không ra trình duyệt.
      </div>

      <div className="qt-wrap">
        <h2 style={{ margin: "8px 0 4px" }}>Quản trị TechShop</h2>
        <p style={{ color: "#6b7280", fontSize: 13, marginBottom: 20 }}>
          Hệ thống nội bộ của doanh nghiệp — tích hợp ChatAI Platform qua API v1 (server-to-server).{" "}
          <a href="/" style={{ color: "#2563eb" }}>← Về cửa hàng</a>
        </p>

        {!hasKey ? (
          <div className="qt-note">
            <strong>Chưa cấu hình khóa bí mật.</strong> Mở <code>WEB-DEMO/.env</code>, thêm dòng:
            <br />
            <code>CHATAI_SECRET_KEY=chatai_sk_...</code> (tạo ở Dashboard ChatAI → API Keys)
            <br />
            rồi khởi động lại <code>npm run web-demo</code>. Lưu ý: <em>không</em> dùng tiền tố{" "}
            <code>NEXT_PUBLIC_</code> — khóa bí mật chỉ được sống ở phía server.
          </div>
        ) : (
          <>
            {params.synced && <div className="qt-ok">✅ Đã đồng bộ <strong>{params.synced}</strong> sản phẩm sang ChatAI. Mở Dashboard → Sản phẩm (hoặc hỏi chatbot) để kiểm tra.</div>}
            {params.error && <div className="qt-err">❌ Lỗi đồng bộ: {params.error}</div>}

            {/* ====== ĐỒNG BỘ KHO TỪ FILE → ChatAI (POST /api/v1/products, chia lô 100) ====== */}
            <div className="qt-card">
              <h3>📦 Đồng bộ kho hàng sang ChatAI (từ file)</h3>
              <p className="sub">
                Mô phỏng nghiệp vụ thật: kho hàng của doanh nghiệp là một file xuất từ Excel/phần mềm kho
                (JSON hoặc CSV) — upload lên, backend TechShop tự chia lô và đẩy toàn bộ sang ChatAI qua API v1.
              </p>
              <form action={importWarehouseFile} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <input type="file" name="file" accept=".json,.csv" required style={{ fontSize: 13 }} />
                <button className="qt-btn" type="submit">Đồng bộ file kho →</button>
              </form>
              <p style={{ fontSize: 12, color: "#6b7280", marginTop: 10 }}>
                📄 Chưa có file? Tải file mẫu:{" "}
                <a href="/kho-hang-mau.json" download style={{ color: "#2563eb", fontWeight: 600 }}>kho 100 sản phẩm</a>
                {" · "}
                <a href="/kho-hang-50-moi.json" download style={{ color: "#2563eb", fontWeight: 600 }}>đợt nhập mới 50 sản phẩm</a>{" "}
                rồi chọn để demo. Định dạng: JSON (mảng sản phẩm) hoặc CSV có header <code>id,name,category,price,stock</code>.
              </p>
            </div>

            {/* ====== Đồng bộ nhanh 2 SP gõ cứng (demo tối giản) ====== */}
            <div className="qt-card">
              <h3>⚡ Đồng bộ nhanh (2 sản phẩm mẫu trong code)</h3>
              <p className="sub">Bản rút gọn để hiểu luồng: 2 sản phẩm này nằm cứng trong code backend TechShop, bấm là đẩy sang.</p>
              <div className="qt-kho">
                {WAREHOUSE_CATALOG.map((p) => (
                  <div key={p.id} className="qt-sp">
                    <strong>{p.name}</strong> ({p.id})<br />
                    {p.price.toLocaleString("vi-VN")}đ · kho: {p.stock}
                  </div>
                ))}
              </div>
              <form action={syncProducts}>
                <button className="qt-btn" type="submit" style={{ background: "#6b7280" }}>Đồng bộ {WAREHOUSE_CATALOG.length} sản phẩm →</button>
              </form>
            </div>

            {/* ====== HỘI THOẠI ← ChatAI (GET /api/v1/conversations) ====== */}
            <div className="qt-card">
              <h3>💬 Hội thoại khách hàng (kéo về từ ChatAI)</h3>
              <p className="sub">10 hội thoại mới nhất — dữ liệu đổ về &quot;CRM&quot; của TechShop qua API, không cần mở Dashboard ChatAI.</p>
              {error ? (
                <div className="qt-err">❌ {error}</div>
              ) : convs.length === 0 ? (
                <p style={{ color: "#9ca3af", fontSize: 13 }}>Chưa có hội thoại nào. Mở trang chủ và chat thử với widget.</p>
              ) : (
                <table className="qt-table">
                  <thead>
                    <tr><th>Khách</th><th>Trạng thái</th><th>Tin nhắn cuối</th><th>Số tin</th><th>Cập nhật</th></tr>
                  </thead>
                  <tbody>
                    {convs.map((c) => {
                      const last = c.messages?.[c.messages.length - 1];
                      return (
                        <tr key={c.id}>
                          <td><strong>{c.customer_name}</strong></td>
                          <td>{STATUS_LABEL[c.status] ?? c.status}</td>
                          <td className="qt-msg">{last ? `${last.role === "user" ? "👤" : "🤖"} ${last.content}` : "—"}</td>
                          <td>{c.messages?.length ?? 0}</td>
                          <td>{new Date(c.updated_at).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
