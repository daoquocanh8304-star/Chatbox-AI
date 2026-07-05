"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import { useShop } from "@/FRONTEND/context/ShopContext";

interface ApiKey {
  id: string;
  name: string;
  type: "publishable" | "secret";
  key_display: string;
  created_at: string;
  last_used_at: string | null;
  is_active: boolean;
}

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
}

function formatDate(iso: string | null) {
  if (!iso) return "Chưa sử dụng";
  return new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export default function APIKeys() {
  const { selectedShopId } = useShop();
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyFull, setNewKeyFull] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, string>>({});
  const [revealingId, setRevealingId] = useState<string | null>(null);
  // Khóa CÔNG KHAI để nhúng widget (chatai_pk_...) — tự cấp cho mỗi doanh nghiệp
  const [widgetKey, setWidgetKey] = useState<string | null>(null);
  const [embedCopied, setEmbedCopied] = useState(false);
  // Origin của app (nơi phục vụ widget.js) — hydration-safe, không setState trong effect
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "https://your-domain.com"
  );

  function embedSnippet(apiKey: string) {
    return `<script src="${origin}/widget.js" data-key="${apiKey}" async></script>`;
  }

  // Nạp khóa công khai để nhúng widget (tự tạo nếu chưa có). setState nằm trong .then
  // (bất đồng bộ) nên không vi phạm quy tắc setState-in-effect.
  useEffect(() => {
    if (!selectedShopId) return;
    setWidgetKey(null);
    const token = getToken();
    fetch(`/api/widget-key?shop=${selectedShopId}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setWidgetKey(d?.key_full ?? null))
      .catch(() => {});
  }, [selectedShopId]);

  function copyEmbedPanel() {
    if (!widgetKey) return;
    navigator.clipboard.writeText(embedSnippet(widgetKey));
    setEmbedCopied(true);
    setTimeout(() => setEmbedCopied(false), 2000);
  }

  function previewPanel() {
    if (!widgetKey) return;
    window.open(`/embed?key=${encodeURIComponent(widgetKey)}`, "_blank", "width=420,height=680");
  }

  const fetchKeys = useCallback(async () => {
    if (!selectedShopId) return;
    const token = getToken();
    const res = await fetch(`/api/api-keys?shop=${selectedShopId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.ok) {
      const data = await res.json();
      setKeys(data.keys);
    }
    setLoading(false);
  }, [selectedShopId]);

  useEffect(() => { fetchKeys(); }, [fetchKeys]);

  async function createKey() {
    if (!newKeyName.trim()) return;
    setCreating(true);
    setError(null);
    const token = getToken();
    const res = await fetch("/api/api-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ name: newKeyName.trim(), shopId: selectedShopId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Tạo key thất bại");
      setCreating(false);
      return;
    }
    setNewKeyFull(data.key_full);
    setNewKeyName("");
    setCreating(false);
    fetchKeys();
  }

  async function revokeKey(id: string) {
    if (!confirm("Xoá API key này? Hành động không thể hoàn tác.")) return;
    const token = getToken();
    await fetch(`/api/api-keys/${id}`, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    setKeys(keys.filter((k) => k.id !== id));
  }

  function copyText(text: string, id: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function copyFullKey(id: string) {
    // Nếu đã reveal rồi thì dùng luôn, không cần fetch thêm
    const full = revealedKeys[id] ?? await (async () => {
      const token = getToken();
      const res = await fetch(`/api/api-keys/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.key_full as string;
    })();
    if (!full) return;
    navigator.clipboard.writeText(full);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function toggleReveal(id: string) {
    if (revealedKeys[id]) {
      setRevealedKeys((prev) => { const n = { ...prev }; delete n[id]; return n; });
      return;
    }
    setRevealingId(id);
    const token = getToken();
    const res = await fetch(`/api/api-keys/${id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (res.ok) {
      const data = await res.json();
      setRevealedKeys((prev) => ({ ...prev, [id]: data.key_full }));
    }
    setRevealingId(null);
  }

  // Danh sách chỉ hiện key BÍ MẬT (secret). Khóa công khai để nhúng widget
  // được quản lý tự động và hiển thị riêng ở bảng "Mã nhúng".
  const secretKeys = keys.filter((k) => k.type === "secret");

  return (
    <div className="h-full overflow-y-auto bg-gray-50 dark:bg-gray-900 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">API Keys</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">Dùng API key để tích hợp ChatAI vào hệ thống của bạn</p>
        </div>
        <button
          onClick={() => { setShowCreate(true); setNewKeyFull(null); setError(null); }}
          className="flex items-center gap-2 bg-blue-600 text-white text-sm px-4 py-2 rounded-xl font-medium hover:bg-blue-700 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
          Tạo API Key
        </button>
      </div>

      <div className="mb-5 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4 flex items-start gap-3 max-w-3xl">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
        <p className="text-xs text-yellow-800 dark:text-yellow-300"><strong>API key</strong> (<code>chatai_sk_</code>) là khóa <strong>bí mật</strong> để tích hợp API — giữ kín, không chia sẻ, không nhúng vào web. Để nhúng chatbot vào website, dùng <strong>Khóa nhúng widget</strong> công khai ở mục <strong>Mã nhúng</strong> bên dưới (lộ ra cũng an toàn).</p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden max-w-3xl">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">API key bí mật</h2>
            <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">Dùng cho tích hợp API server — giữ kín, không nhúng vào web</p>
          </div>
          <span className="text-xs text-gray-500 dark:text-gray-400">{secretKeys.length} keys</span>
        </div>

        {loading ? (
          <div className="px-5 py-10 text-center text-gray-400 dark:text-gray-500 text-sm">Đang tải...</div>
        ) : secretKeys.length === 0 ? (
          <div className="px-5 py-10 text-center text-gray-400 dark:text-gray-500 text-sm">Chưa có API key bí mật nào. Tạo key đầu tiên của bạn.</div>
        ) : (
          <div className="divide-y divide-gray-50 dark:divide-gray-700">
            {secretKeys.map((k) => (
              <div key={k.id} className="px-5 py-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 dark:text-white text-sm">{k.name}</span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${k.is_active ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400" : "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400"}`}>
                      {k.is_active ? "Hoạt động" : "Không dùng"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => copyFullKey(k.id)}
                      className={`text-xs px-3 py-1.5 rounded-lg font-medium border transition-all ${copiedId === k.id ? "bg-green-600 text-white border-green-600" : "border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-blue-300 hover:text-blue-600 dark:hover:text-blue-400"}`}
                    >
                      {copiedId === k.id ? "✓ Đã copy" : "Copy key"}
                    </button>
                    <button
                      onClick={() => revokeKey(k.id)}
                      className="text-xs border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-3 py-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors font-medium"
                    >
                      Xoá
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-700 rounded-lg px-3 py-2 mb-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                  <code className="text-xs text-gray-500 dark:text-gray-400 font-mono flex-1 break-all">
                    {revealedKeys[k.id] ?? k.key_display}
                  </code>
                  <button
                    onClick={() => revealedKeys[k.id] ? copyText(revealedKeys[k.id], `copy-${k.id}`) : toggleReveal(k.id)}
                    title={revealedKeys[k.id] ? "Copy full key" : "Hiện key"}
                    className="text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
                  >
                    {revealingId === k.id ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="animate-spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                    ) : revealedKeys[k.id] ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    )}
                  </button>
                </div>
                <div className="flex items-center gap-4 text-[10px] text-gray-400 dark:text-gray-500">
                  <span>Tạo: {formatDate(k.created_at)}</span>
                  <span>·</span>
                  <span>Dùng lần cuối: {formatDate(k.last_used_at)}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Hướng dẫn dùng API v1 với khóa bí mật */}
        <div className="px-5 py-4 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40">
          <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
            Khóa bí mật dùng để gọi <span className="text-blue-600 dark:text-blue-400">API v1</span> từ server của bạn (không chạy trên trình duyệt):
          </p>
          <div className="space-y-2">
            <div className="bg-gray-900 rounded-lg p-3">
              <p className="text-[10px] text-gray-500 mb-1"># Xuất hội thoại về CRM của bạn</p>
              <code className="text-[11px] text-green-400 font-mono break-all block">
                curl {origin}/api/v1/conversations -H &quot;Authorization: Bearer chatai_sk_...&quot;
              </code>
            </div>
            <div className="bg-gray-900 rounded-lg p-3">
              <p className="text-[10px] text-gray-500 mb-1"># Đồng bộ sản phẩm từ phần mềm quản kho (upsert theo id, tối đa 100/lần)</p>
              <code className="text-[11px] text-green-400 font-mono break-all block">
                curl -X POST {origin}/api/v1/products -H &quot;Authorization: Bearer chatai_sk_...&quot; -H &quot;Content-Type: application/json&quot; -d &apos;{"{"}&quot;products&quot;:[{"{"}&quot;id&quot;:&quot;SP01&quot;,&quot;name&quot;:&quot;Tên SP&quot;,&quot;category&quot;:&quot;Nhóm&quot;,&quot;price&quot;:1000000,&quot;stock&quot;:5{"}"}]{"}"}&apos;
              </code>
            </div>
          </div>
          <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-2">
            Khóa để trong <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded">.env</code> phía server của doanh nghiệp — không dùng tiền tố <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded">NEXT_PUBLIC_</code>, không đưa vào mã chạy trên trình duyệt. Giới hạn 60 yêu cầu/phút.
          </p>
        </div>
      </div>

      {/* Bảng Mã nhúng (Embed code) — tách riêng */}
      <div className="mt-5 max-w-3xl bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>
          <h2 className="font-semibold text-gray-900 dark:text-white">Mã nhúng vào website</h2>
        </div>

        <div className="p-5">
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
            Copy đoạn mã dưới đây và dán vào website của bạn, ngay trước thẻ <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded text-xs">&lt;/body&gt;</code>:
          </p>

          <div className="bg-gray-900 rounded-xl p-4 relative">
            <code className="text-xs text-green-400 font-mono break-all block pr-16 leading-relaxed">
              {embedSnippet(widgetKey ?? "chatai_pk_...")}
            </code>
            <button
              onClick={copyEmbedPanel}
              disabled={!widgetKey}
              className={`absolute top-3 right-3 text-xs px-3 py-1.5 rounded-lg font-medium transition-all disabled:opacity-50 ${embedCopied ? "bg-green-500 text-white" : "bg-gray-700 text-gray-300 hover:bg-gray-600"}`}
            >
              {embedCopied ? "✓ Đã copy" : "Copy"}
            </button>
          </div>

          <div className="flex items-start gap-1.5 mt-2 text-[11px] text-gray-500 dark:text-gray-400">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 9.9-1" /></svg>
            <span>Khóa <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded">chatai_pk_</code> này là <strong>công khai</strong> — lộ ra ngoài cũng an toàn, chỉ định danh doanh nghiệp cho widget, không cấp quyền quản trị.</span>
          </div>

          <div className="flex items-center gap-3 mt-3">
            <button
              onClick={previewPanel}
              disabled={!widgetKey}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-blue-300 hover:text-blue-600 dark:hover:text-blue-400 transition-all disabled:opacity-50"
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>
              Xem thử widget
            </button>
            <span className="text-[11px] text-gray-400 dark:text-gray-500">Mở widget ngay trên trình duyệt để kiểm tra.</span>
          </div>

          <ol className="text-xs text-gray-500 dark:text-gray-400 space-y-1 mt-4 list-decimal list-inside border-t border-gray-100 dark:border-gray-700 pt-4">
            <li>Copy đoạn mã trên (đã gắn sẵn khóa công khai của bạn).</li>
            <li>Dán vào website, ngay trước thẻ <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded">&lt;/body&gt;</code>.</li>
            <li>Lưu lại — bong bóng chat xuất hiện ở góc phải, hội thoại tự lưu về mục <span className="font-medium text-gray-700 dark:text-gray-300">Hội thoại</span>.</li>
          </ol>
        </div>
      </div>

      {/* Create modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6">
            {!newKeyFull ? (
              <>
                <h2 className="font-bold text-gray-900 dark:text-white text-lg mb-4">Tạo API Key mới</h2>
                <div>
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 block">Tên mô tả</label>
                  <input
                    type="text"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && createKey()}
                    placeholder="VD: Website Production"
                    className="w-full border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-800 mb-3"
                    autoFocus
                  />
                </div>

                <p className="text-[11px] text-gray-400 dark:text-gray-500 mb-3 -mt-1">🔒 Đây là <strong>API key bí mật</strong> (<code>chatai_sk_</code>) để tích hợp API server — giữ kín. Muốn nhúng chatbot vào web thì dùng <strong>Mã nhúng</strong> ở bảng ngoài.</p>

                {error && <p className="text-xs text-red-600 dark:text-red-400 mb-3">{error}</p>}

                <div className="flex gap-2">
                  <button onClick={() => setShowCreate(false)} className="flex-1 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700">Huỷ</button>
                  <button onClick={createKey} disabled={creating || !newKeyName.trim()} className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                    {creating ? "Đang tạo..." : "Tạo Key"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="text-center mb-4">
                  <div className="w-12 h-12 bg-green-100 dark:bg-green-900/40 rounded-full flex items-center justify-center mx-auto mb-3">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </div>
                  <h2 className="font-bold text-gray-900 dark:text-white text-lg mb-1">Key đã được tạo!</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Sao chép và lưu ngay. Key này sẽ không hiển thị lại.</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-3 mb-4">
                  <code className="text-xs text-gray-700 dark:text-gray-200 font-mono break-all">{newKeyFull}</code>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => copyText(newKeyFull, "modal")}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all ${copiedId === "modal" ? "bg-green-600 text-white border-green-600" : "border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"}`}
                  >
                    {copiedId === "modal" ? "✓ Đã copy" : "Sao chép"}
                  </button>
                  <button onClick={() => { setShowCreate(false); setNewKeyFull(null); }} className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700">Xong</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
