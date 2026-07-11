"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { useShop } from "@/FRONTEND/context/ShopContext";
import { MENU, menuMotion } from "@/FRONTEND/components/ui/kit";

const PANEL_W = 256; // w-64

function Ic({ d, size = 15, className = "" }: { d: React.ReactNode; size?: number; className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {d}
    </svg>
  );
}
const IC = {
  store: (<><path d="M3 9l1-5h16l1 5" /><path d="M5 9v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" /><path d="M9 22V12h6v10" /></>),
  chevron: <polyline points="6 9 12 15 18 9" />,
  check: <polyline points="20 6 9 17 4 12" />,
  plus: (<><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></>),
};

export default function ShopSelector() {
  const { shops, selectedShopId, selectShop, addShop, loading } = useShop();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number; up: boolean }>({ left: 0, up: false });
  const ref = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  // Vị trí panel tính từ nút (fixed) — render qua portal nên không bị thẻ/khung nào che.
  function toggle() {
    if (open) { setOpen(false); return; }
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const menuH = 96 + shops.length * 40; // ước lượng để quyết định mở lên/xuống khi sát đáy
    const up = window.innerHeight - r.bottom < menuH + 16;
    setPos({
      left: Math.max(8, Math.min(r.left, window.innerWidth - PANEL_W - 8)),
      top: up ? undefined : r.bottom + 6,
      bottom: up ? window.innerHeight - r.top + 6 : undefined,
      up,
    });
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      const t = e.target as Node;
      if (!btnRef.current?.contains(t) && !menuRef.current?.contains(t)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setOpen(false); btnRef.current?.focus(); }
    }
    const close = () => setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true); // cuộn tầng nào cũng đóng, tránh menu trôi lệch nút
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  async function handleCreate() {
    setOpen(false);
    const name = window.prompt("Tên cửa hàng mới:");
    if (name?.trim()) {
      const err = await addShop(name.trim());
      if (err) window.alert(err);
    }
  }

  if (loading) {
    return <div className="h-9 w-48 rounded-lg bg-gray-100 dark:bg-white/[0.05] animate-pulse" />;
  }

  const current = shops.find((s) => s.id === selectedShopId);

  return (
    <div ref={ref} className="relative">
      <button
        ref={btnRef}
        onClick={toggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex min-w-[190px] items-center gap-2 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-gray-800 transition hover:border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/30 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:hover:border-cyan-400/30"
      >
        <span className="grid h-5 w-5 place-items-center rounded-md bg-gradient-to-br from-blue-500 to-cyan-400 text-white shrink-0">
          <Ic d={IC.store} size={11} />
        </span>
        <span className="flex-1 truncate text-left font-medium">{current?.name ?? "Chọn cửa hàng"}</span>
        <Ic d={IC.chevron} size={15} className={`text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {mounted && createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={menuRef}
              role="listbox"
              aria-label="Cửa hàng của bạn"
              {...menuMotion(pos.up)}
              style={{ position: "fixed", left: pos.left, top: pos.top, bottom: pos.bottom, width: PANEL_W, zIndex: 999999 }}
              className={`${MENU.panel} ${pos.up ? "origin-bottom" : "origin-top"}`}
            >
            <p className={MENU.heading}>Cửa hàng của bạn</p>
            <div className="max-h-64 overflow-y-auto">
              {shops.map((s, i) => {
                const active = s.id === selectedShopId;
                return (
                  <motion.button
                    key={s.id}
                    role="option"
                    aria-selected={active}
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.025 * i, duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    onClick={() => { selectShop(s.id); setOpen(false); }}
                    className={`${MENU.item} !text-sm ${
                      active ? MENU.itemActive : `${MENU.itemInactive} hover:bg-gray-100 dark:hover:bg-white/[0.06]`
                    }`}
                  >
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md transition-colors ${
                      active ? "bg-gradient-to-br from-blue-500 to-cyan-400 text-white shadow-sm shadow-cyan-500/25" : "bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400"
                    }`}>
                      <Ic d={IC.store} size={12} />
                    </span>
                    <span className="flex-1 truncate font-medium">{s.name}</span>
                    {active && <Ic d={IC.check} size={15} className="text-cyan-500 dark:text-cyan-300" />}
                  </motion.button>
                );
              })}
            </div>
            <div className={MENU.divider} />
            <button
              onClick={handleCreate}
              className={`${MENU.item} !text-sm font-medium text-brand-600 hover:bg-blue-50 dark:text-cyan-300 dark:hover:bg-cyan-400/10`}
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-dashed border-brand-300 text-brand-500 dark:border-cyan-400/30 dark:text-cyan-300">
                <Ic d={IC.plus} size={12} />
              </span>
              Tạo cửa hàng mới
            </button>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
