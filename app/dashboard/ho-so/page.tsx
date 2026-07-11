"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Card, Reveal, Badge, Ic } from "@/FRONTEND/components/ui/kit";
import { broadcastUserUpdate } from "@/FRONTEND/hooks/use-current-user";

interface Profile {
  id: string;
  name: string;
  email: string;
  company?: string | null;
  phone?: string | null;
  address?: string | null;
  avatar?: string | null;
  plan?: string | null;
  created_at: string;
}

const IC = {
  user: (<><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>),
  building: (<><rect x="4" y="2" width="16" height="20" rx="2" /><line x1="9" y1="7" x2="9" y2="7.01" /><line x1="15" y1="7" x2="15" y2="7.01" /><line x1="9" y1="11" x2="9" y2="11.01" /><line x1="15" y1="11" x2="15" y2="11.01" /><path d="M9 22v-4h6v4" /></>),
  phone: <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.94.36 1.86.68 2.75a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.33-1.33a2 2 0 0 1 2.11-.45c.89.32 1.81.55 2.75.68A2 2 0 0 1 22 16.92z" />,
  mail: (<><path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" /><polyline points="22,6 12,13 2,6" /></>),
  pin: (<><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></>),
  lock: (<><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>),
  check: <polyline points="20 6 9 17 4 12" />,
  spark: <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />,
  camera: (<><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></>),
  close: (<><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>),
  zoomIn: (<><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /><line x1="11" y1="8" x2="11" y2="14" /><line x1="8" y1="11" x2="14" y2="11" /></>),
};

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
}
function authHeaders(json = false): Record<string, string> {
  const t = getToken();
  return { ...(json ? { "Content-Type": "application/json" } : {}), ...(t ? { Authorization: `Bearer ${t}` } : {}) };
}
function fmtDate(iso?: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "long", year: "numeric" });
}

const inputCls =
  "w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 outline-none transition placeholder-gray-400 focus:border-cyan-400/40 focus:ring-2 focus:ring-cyan-400/20 dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-100 dark:placeholder-gray-500";
const labelCls = "mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-gray-600 dark:text-gray-400";

/* ============================================================
 * Modal crop ảnh đại diện: kéo để canh vị trí + slider phóng to,
 * xuất JPEG 256x256 (data-URL) — không cần thư viện ngoài.
 * ============================================================ */
const VIEW = 260; // cạnh khung crop hiển thị (px)
const OUT = 256;  // cạnh ảnh xuất ra (px)

function AvatarCropModal({ file, onCancel, onDone }: { file: File; onCancel: () => void; onDone: (dataUrl: string) => void }) {
  // Đọc file bằng FileReader (data URL) thay vì createObjectURL:
  // object URL + revoke trong cleanup bị React StrictMode (dev) thu hồi ngay
  // sau lần mount đầu → ảnh không load được, không crop được.
  const [url, setUrl] = useState<string | null>(null);
  const [loadErr, setLoadErr] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 }); // góc trái-trên của ảnh so với khung
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const reader = new FileReader();
    reader.onload = () => setUrl(reader.result as string);
    reader.onerror = () => setLoadErr(true);
    reader.readAsDataURL(file);
  }, [file]);

  const fit = dims ? Math.max(VIEW / dims.w, VIEW / dims.h) : 1; // scale tối thiểu để phủ kín khung
  const dispW = dims ? dims.w * fit * zoom : VIEW;
  const dispH = dims ? dims.h * fit * zoom : VIEW;

  function clamp(x: number, y: number, dw = dispW, dh = dispH) {
    return { x: Math.min(0, Math.max(VIEW - dw, x)), y: Math.min(0, Math.max(VIEW - dh, y)) };
  }

  function onImgLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    const img = e.currentTarget;
    const w = img.naturalWidth, h = img.naturalHeight;
    const f = Math.max(VIEW / w, VIEW / h);
    setDims({ w, h });
    setPos({ x: (VIEW - w * f) / 2, y: (VIEW - h * f) / 2 }); // canh giữa ban đầu
  }

  function setZoomKeepCenter(z: number) {
    if (!dims) return;
    const nw = dims.w * fit * z, nh = dims.h * fit * z;
    const ratio = nw / dispW;
    const cx = VIEW / 2, cy = VIEW / 2;
    const nx = cx - (cx - pos.x) * ratio;
    const ny = cy - (cy - pos.y) * ratio;
    setZoom(z);
    setPos(clamp(nx, ny, nw, nh));
  }

  function save() {
    const img = imgRef.current;
    if (!img || !dims) return;
    const canvas = document.createElement("canvas");
    canvas.width = OUT;
    canvas.height = OUT;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const scale = dispW / dims.w; // px hiển thị / px gốc
    const sx = -pos.x / scale, sy = -pos.y / scale, sSize = VIEW / scale;
    ctx.drawImage(img, sx, sy, sSize, sSize, 0, 0, OUT, OUT);
    onDone(canvas.toDataURL("image/jpeg", 0.85));
  }

  return (
    <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onCancel}>
      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-gray-900 dark:shadow-black/60"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold text-gray-900 dark:text-white">Cắt ảnh đại diện</h2>
          <button onClick={onCancel} aria-label="Đóng" className="grid h-8 w-8 place-items-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/5 dark:hover:text-white">
            <Ic d={IC.close} size={16} />
          </button>
        </div>

        {/* Khung crop tròn — kéo ảnh để canh */}
        <div
          className="relative mx-auto overflow-hidden rounded-full border-2 border-cyan-400/40 bg-gray-950 shadow-[0_0_0_9999px_rgba(0,0,0,0.03)] cursor-grab active:cursor-grabbing select-none"
          style={{ width: VIEW, height: VIEW, touchAction: "none" }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y };
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            setPos(clamp(drag.current.x + e.clientX - drag.current.px, drag.current.y + e.clientY - drag.current.py));
          }}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}
        >
          {url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              ref={imgRef}
              src={url}
              alt="Ảnh cần cắt"
              draggable={false}
              onLoad={onImgLoad}
              onError={() => setLoadErr(true)}
              className="pointer-events-none absolute max-w-none"
              style={{ left: pos.x, top: pos.y, width: dispW, height: dispH }}
            />
          ) : (
            <span className="absolute inset-0 grid place-items-center text-xs text-zinc-500">
              {loadErr ? "Không đọc được ảnh" : "Đang tải ảnh..."}
            </span>
          )}
        </div>
        {loadErr && <p className="mt-3 text-center text-sm text-rose-500 dark:text-rose-400">Không đọc được file ảnh này, vui lòng chọn ảnh khác.</p>}

        {/* Slider phóng to */}
        <div className="mt-4 flex items-center gap-3">
          <Ic d={IC.zoomIn} size={15} className="shrink-0 text-gray-400" />
          <input
            type="range" min={1} max={3} step={0.01} value={zoom}
            onChange={(e) => setZoomKeepCenter(Number(e.target.value))}
            className="w-full accent-cyan-400"
            aria-label="Phóng to ảnh"
          />
        </div>
        <p className="mt-2 text-center text-xs text-gray-400 dark:text-gray-500">Kéo ảnh để canh vị trí, kéo thanh trượt để phóng to</p>

        <div className="mt-4 flex gap-2">
          <button onClick={onCancel} className="flex-1 rounded-full border border-gray-200 py-2.5 text-sm font-medium text-gray-600 transition hover:border-gray-300 dark:border-white/15 dark:text-gray-300 dark:hover:border-white/30 dark:hover:text-white">
            Huỷ
          </button>
          <button onClick={save} disabled={!dims} className="flex-1 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50">
            Dùng ảnh này
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ---------- Popup đổi mật khẩu ---------- */
function PasswordModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (pw.next !== pw.confirm) {
      setErr("Mật khẩu mới không khớp");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify({ current: pw.current, next: pw.next }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setErr(data.error ?? "Không thể đổi mật khẩu");
      return;
    }
    onSuccess();
  }

  // Chặn Chrome tự điền/đề xuất mật khẩu đã lưu vào form này:
  // để lộ autofill ở ô "mật khẩu hiện tại" = ai ngồi vào máy cũng đổi được mật khẩu.
  const noAutofill = {
    autoComplete: "off" as const,
    readOnly: true, // Chrome không autofill/đề xuất vào ô readOnly...
    onFocus: (e: React.FocusEvent<HTMLInputElement>) => { e.currentTarget.readOnly = false; }, // ...mở khoá khi người dùng thật sự bấm vào
    "data-lpignore": "true", // báo các trình quản lý mật khẩu (LastPass...) bỏ qua
    "data-form-type": "other",
  };

  return (
    <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <motion.form
        initial={{ opacity: 0, y: 10, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        autoComplete="off"
        className="relative w-full max-w-sm overflow-hidden rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-gray-900 dark:shadow-black/60"
      >
        {/* Ô mồi ẩn: Chrome muốn autofill thì đổ vào đây thay vì các ô thật */}
        <input type="text" tabIndex={-1} aria-hidden="true" style={{ display: "none" }} autoComplete="username" readOnly />
        <input type="password" tabIndex={-1} aria-hidden="true" style={{ display: "none" }} autoComplete="current-password" readOnly />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-28 hidden dark:block bg-[radial-gradient(ellipse_60%_100%_at_50%_0%,rgba(34,211,238,0.12),transparent_70%)]" />
        <div className="relative mb-1 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-bold text-gray-900 dark:text-white">
            <Ic d={IC.lock} size={16} className="text-cyan-500 dark:text-cyan-300" /> Đổi mật khẩu
          </h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="grid h-8 w-8 place-items-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/5 dark:hover:text-white">
            <Ic d={IC.close} size={16} />
          </button>
        </div>
        <p className="relative mb-4 text-xs text-gray-400 dark:text-gray-500">Mật khẩu mới cần tối thiểu 6 ký tự.</p>

        <div className="relative space-y-3">
          <input type="password" required name="pw-a" className={inputCls} placeholder="Mật khẩu hiện tại" value={pw.current} onChange={(e) => setPw((s) => ({ ...s, current: e.target.value }))} {...noAutofill} />
          <input type="password" required name="pw-b" className={inputCls} placeholder="Mật khẩu mới" value={pw.next} onChange={(e) => setPw((s) => ({ ...s, next: e.target.value }))} {...noAutofill} />
          <input type="password" required name="pw-c" className={inputCls} placeholder="Nhập lại mật khẩu mới" value={pw.confirm} onChange={(e) => setPw((s) => ({ ...s, confirm: e.target.value }))} {...noAutofill} />
        </div>
        {err && <p className="relative mt-3 text-sm text-rose-600 dark:text-rose-400">{err}</p>}

        <div className="relative mt-5 flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-full border border-gray-200 py-2.5 text-sm font-medium text-gray-600 transition hover:border-gray-300 dark:border-white/15 dark:text-gray-300 dark:hover:border-white/30 dark:hover:text-white">
            Huỷ
          </button>
          <button type="submit" disabled={saving || !pw.current || !pw.next || !pw.confirm} className="flex-1 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50">
            {saving ? "Đang đổi..." : "Xác nhận"}
          </button>
        </div>
      </motion.form>
    </div>
  );
}

/* ============================ TRANG ============================ */
export default function HoSo() {
  const [p, setP] = useState<Profile | null>(null);
  const [form, setForm] = useState({ name: "", company: "", phone: "", email: "", address: "" });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Avatar
  const fileRef = useRef<HTMLInputElement>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [avatarSaving, setAvatarSaving] = useState(false);

  // Đổi mật khẩu
  const [showPwModal, setShowPwModal] = useState(false);
  const [pwOk, setPwOk] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { headers: authHeaders() })
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setP(d.user);
          setForm({
            name: d.user.name ?? "",
            company: d.user.company ?? "",
            phone: d.user.phone ?? "",
            email: d.user.email ?? "",
            address: d.user.address ?? "",
          });
        }
      })
      .catch(() => {});
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/auth/profile", {
      method: "PATCH",
      headers: authHeaders(true),
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setMsg({ type: "err", text: data.error ?? "Không thể lưu" });
      return;
    }
    setP(data.user);
    broadcastUserUpdate(data.user); // header góc phải cập nhật tên/avatar ngay
    setMsg({ type: "ok", text: "Đã lưu hồ sơ thành công" });
  }

  function pickAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = ""; // cho phép chọn lại cùng file
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setMsg({ type: "err", text: "Vui lòng chọn file ảnh" });
      return;
    }
    if (f.size > 8 * 1024 * 1024) {
      setMsg({ type: "err", text: "Ảnh tối đa 8MB" });
      return;
    }
    setCropFile(f);
  }

  async function saveAvatar(dataUrl: string) {
    setCropFile(null);
    setAvatarSaving(true);
    setMsg(null);
    const res = await fetch("/api/auth/profile", {
      method: "PATCH",
      headers: authHeaders(true),
      body: JSON.stringify({ avatar: dataUrl }),
    });
    const data = await res.json().catch(() => ({}));
    setAvatarSaving(false);
    if (!res.ok) {
      setMsg({ type: "err", text: data.error ?? "Không thể lưu ảnh" });
      return;
    }
    setP(data.user);
    broadcastUserUpdate(data.user); // avatar trên header đổi ngay, không cần reload
    setMsg({ type: "ok", text: "Đã cập nhật ảnh đại diện" });
  }

  const initial = (p?.name || form.name || "?").charAt(0).toUpperCase();
  const isPro = p?.plan === "pro";

  return (
    <div className="relative mx-auto max-w-5xl">
      <div aria-hidden className="pointer-events-none absolute -top-20 right-0 h-56 w-56 rounded-full bg-cyan-400/10 blur-3xl dark:bg-cyan-400/15" />

      {cropFile && (
        <AvatarCropModal
          key={`${cropFile.name}-${cropFile.lastModified}-${cropFile.size}`}
          file={cropFile}
          onCancel={() => setCropFile(null)}
          onDone={saveAvatar}
        />
      )}
      {showPwModal && (
        <PasswordModal
          onClose={() => setShowPwModal(false)}
          onSuccess={() => { setShowPwModal(false); setPwOk(true); }}
        />
      )}

      <Reveal className="relative mb-6" once={false}>
        <h1 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">Hồ sơ doanh nghiệp</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Thông tin liên hệ của chủ tài khoản. Khác với thông tin từng cửa hàng trong Cài đặt cửa hàng.
        </p>
      </Reveal>

      <div className="relative grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Thông tin liên hệ */}
        <Reveal className="lg:col-span-2" index={0}>
          <Card as="form" className="p-6">
            <h2 className="mb-5 font-semibold text-gray-900 dark:text-white">Thông tin liên hệ</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}><Ic d={IC.user} size={13} /> Họ và tên</label>
                <input className={inputCls} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Nguyễn Văn A" />
              </div>
              <div>
                <label className={labelCls}><Ic d={IC.building} size={13} /> Tên doanh nghiệp</label>
                <input className={inputCls} value={form.company} onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))} placeholder="VD: Công ty TNHH ABC" />
              </div>
              <div>
                <label className={labelCls}><Ic d={IC.phone} size={13} /> Số điện thoại</label>
                <input className={inputCls} value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="0901 234 567" inputMode="tel" />
              </div>
              <div>
                <label className={labelCls}><Ic d={IC.mail} size={13} /> Email đăng nhập</label>
                <input className={inputCls} value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="you@example.com" inputMode="email" />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}><Ic d={IC.pin} size={13} /> Địa chỉ</label>
                <textarea rows={2} className={`${inputCls} resize-none`} value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                onClick={saveProfile}
                disabled={saving || !form.name.trim()}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
              >
                {saving ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
              {msg && (
                <span className={`inline-flex items-center gap-1.5 text-sm ${msg.type === "ok" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                  {msg.type === "ok" && <Ic d={IC.check} size={15} />}
                  {msg.text}
                </span>
              )}
            </div>
          </Card>
        </Reveal>

        {/* Cột phải: tóm tắt tài khoản + bảo mật */}
        <div className="flex flex-col gap-5">
          <Reveal index={1}>
            <Card className="p-6 text-center">
              {/* Avatar: bấm để tải ảnh lên + crop */}
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickAvatar} />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={avatarSaving}
                title="Đổi ảnh đại diện"
                className="group relative mx-auto mb-3 block h-20 w-20 rounded-full ring-2 ring-white/10 transition active:scale-95 disabled:opacity-60"
              >
                {p?.avatar ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={p.avatar} alt="Ảnh đại diện" className="h-full w-full rounded-full object-cover shadow-lg shadow-cyan-500/25" />
                ) : (
                  <span className="grid h-full w-full place-items-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 text-2xl font-bold text-white shadow-lg shadow-cyan-500/25">
                    {initial}
                  </span>
                )}
                <span className="absolute inset-0 grid place-items-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100">
                  <Ic d={IC.camera} size={20} />
                </span>
                <span className="absolute -bottom-0.5 -right-0.5 grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-gradient-to-r from-blue-500 to-cyan-400 text-white shadow dark:border-gray-900">
                  <Ic d={IC.camera} size={12} />
                </span>
              </button>
              {avatarSaving && <p className="mb-1 text-xs text-cyan-500 dark:text-cyan-300">Đang lưu ảnh...</p>}

              <p className="font-semibold text-gray-900 dark:text-white">{p?.name ?? "..."}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">{p?.email ?? ""}</p>
              <div className="mt-3 flex items-center justify-center">
                <Badge tone={isPro ? "cyan" : "neutral"}>
                  <Ic d={IC.spark} size={11} /> Gói {isPro ? "Pro" : "Free"}
                </Badge>
              </div>
              <p className="mt-3 text-xs text-gray-400 dark:text-gray-500">Thành viên từ {fmtDate(p?.created_at)}</p>
              <Link href="/dashboard/goi-dich-vu" className="mt-4 inline-flex w-full items-center justify-center gap-1 rounded-full border border-gray-200 py-2 text-xs font-medium text-brand-600 transition hover:border-cyan-400/40 dark:border-white/10 dark:text-cyan-300 dark:hover:border-cyan-400/30">
                Quản lý gói dịch vụ →
              </Link>
            </Card>
          </Reveal>

          <Reveal index={2}>
            <Card className="p-6">
              <h2 className="mb-2 flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
                <Ic d={IC.lock} size={16} className="text-cyan-500 dark:text-cyan-300" /> Bảo mật
              </h2>
              <p className="mb-4 text-xs text-gray-400 dark:text-gray-500">
                Đổi mật khẩu định kỳ để bảo vệ tài khoản doanh nghiệp của bạn.
              </p>
              {pwOk && (
                <p className="mb-3 flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400">
                  <Ic d={IC.check} size={15} /> Đã đổi mật khẩu thành công
                </p>
              )}
              <button
                type="button"
                onClick={() => { setShowPwModal(true); setPwOk(false); }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-gray-200 py-2.5 text-sm font-medium text-gray-700 transition hover:border-cyan-400/40 hover:text-gray-900 active:scale-[0.98] dark:border-white/15 dark:text-gray-200 dark:hover:border-cyan-400/30 dark:hover:text-white"
              >
                <Ic d={IC.lock} size={14} />
                Đổi mật khẩu
              </button>
            </Card>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
