"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

/* ============================================================
 * Bộ primitive UI cho dashboard — dark-first, accent blue→cyan,
 * chất liệu glass, motion tôn trọng prefers-reduced-motion.
 * Dùng chung để mọi trang có cùng ngôn ngữ với landing page.
 * ============================================================ */

const EASE = [0.16, 1, 0.3, 1] as const;

/* Hiện dần khi vào viewport (hoặc khi mount). Stagger qua `index`. */
export function Reveal({
  children,
  className = "",
  index = 0,
  y = 14,
  once = true,
}: {
  children: React.ReactNode;
  className?: string;
  index?: number;
  y?: number;
  once?: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount: 0.2 }}
      transition={{ duration: 0.5, delay: index * 0.06, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/* Thẻ nền — sáng dùng nền trắng, tối dùng glass mảnh + viền trắng mờ. */
export function Card({
  children,
  className = "",
  hover = false,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  as?: React.ElementType;
}) {
  return (
    <Tag
      className={`rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:border-white/10 dark:bg-white/[0.03] dark:shadow-none ${
        hover
          ? "transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg dark:hover:border-cyan-400/25 dark:hover:bg-white/[0.05]"
          : ""
      } ${className}`}
    >
      {children}
    </Tag>
  );
}

type Tone = "cyan" | "green" | "yellow" | "red" | "blue" | "neutral";
const TONE: Record<Tone, string> = {
  cyan: "bg-cyan-50 text-cyan-700 ring-cyan-600/15 dark:bg-cyan-400/10 dark:text-cyan-300 dark:ring-cyan-400/20",
  blue: "bg-blue-50 text-blue-700 ring-blue-600/15 dark:bg-blue-400/10 dark:text-blue-300 dark:ring-blue-400/20",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20",
  yellow: "bg-amber-50 text-amber-700 ring-amber-600/15 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20",
  red: "bg-rose-50 text-rose-700 ring-rose-600/15 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/20",
  neutral: "bg-gray-100 text-gray-600 ring-gray-500/10 dark:bg-white/5 dark:text-gray-300 dark:ring-white/10",
};

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${TONE[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/* Trạng thái rỗng — icon glass tròn + tiêu đề + mô tả (+ hành động tuỳ chọn). */
export function EmptyState({
  icon,
  title,
  desc,
  action,
  className = "",
}: {
  icon: React.ReactNode;
  title: string;
  desc?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center justify-center px-6 py-14 text-center ${className}`}>
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-cyan-50 text-cyan-500 ring-1 ring-inset ring-cyan-600/10 dark:bg-cyan-400/10 dark:text-cyan-300 dark:ring-cyan-400/15">
        {icon}
      </div>
      <p className="font-medium text-gray-700 dark:text-gray-200">{title}</p>
      {desc && <p className="mt-1 max-w-xs text-sm text-gray-400 dark:text-gray-500">{desc}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* SVG icon stroke-2 dùng chung */
export function Ic({ d, size = 18, className = "" }: { d: React.ReactNode; size?: number; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {d}
    </svg>
  );
}

/* ============================================================
 * HỆ MENU DÙNG CHUNG — một chất liệu cho MỌI dropdown trong app:
 * panel glass mờ (backdrop-blur) + viền trắng 10% + highlight nội
 * tuyến ở mép trên (dark), item active = tint gradient blue→cyan.
 * Mọi menu (TagPicker, ShopSelector, avatar, thông báo, sidebar)
 * đều lấy class từ đây để đồng bộ tuyệt đối.
 * ============================================================ */
export const MENU = {
  panel:
    "rounded-xl border border-gray-200 bg-white/95 p-1.5 backdrop-blur-md shadow-xl shadow-gray-950/10 " +
    "dark:border-white/10 dark:bg-gray-900/90 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_16px_48px_-16px_rgba(0,0,0,0.85)]",
  heading:
    "px-2.5 pt-1.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-400 dark:text-gray-500",
  item:
    "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium outline-none transition-colors",
  itemInactive: "text-gray-700 dark:text-gray-300",
  itemHover: "bg-gray-100 dark:bg-white/[0.06]",
  itemActive:
    "bg-gradient-to-r from-blue-500/10 to-cyan-400/10 text-cyan-700 dark:text-cyan-300",
  divider: "my-1 h-px bg-gray-100 dark:bg-white/8",
} as const;

/** Spring pop chuẩn cho mọi menu */
export const MENU_SPRING = { type: "spring", stiffness: 480, damping: 34, mass: 0.7 } as const;

/** Props motion dựng sẵn cho panel menu (hướng mở xuống / lên) */
export function menuMotion(up = false) {
  return {
    initial: { opacity: 0, y: up ? 6 : -6, scale: 0.96 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: up ? 4 : -4, scale: 0.97, transition: { duration: 0.12, ease: "easeOut" as const } },
    transition: MENU_SPRING,
  };
}

/* ============================================================
 * TagPicker — dropdown đổi trạng thái/nhãn ngay trên bảng.
 * Menu render qua portal ra document.body (vị trí fixed tính từ nút)
 * → không bị khung bảng/vùng cuộn che; tự mở lên khi sát đáy màn hình.
 * Điều hướng đủ bằng bàn phím: ↑↓ chọn, Enter xác nhận, Esc đóng.
 * ============================================================ */
export interface PickerOption {
  value: string;
  label: string;
  /** lớp Tailwind cho chấm màu, VD "bg-amber-400" */
  dot: string;
  tone: Tone;
}

const PICKER_W = 184;

export function TagPicker({
  value, options, heading, saving = false, onPick, title,
}: {
  value: string;
  options: PickerOption[];
  heading?: string;
  saving?: boolean;
  onPick: (value: string) => void;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [hi, setHi] = useState(0); // mục đang được highlight (chuột hoặc phím ↑↓)
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number; up: boolean }>({ left: 0, up: false });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const current = options.find((o) => o.value === value) ?? options[0];
  const menuH = 44 + options.length * 37; // ước lượng để quyết định mở lên/xuống

  useEffect(() => setMounted(true), []);

  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const up = window.innerHeight - r.bottom < menuH + 16;
    setPos({
      left: Math.max(8, Math.min(r.right - PICKER_W, window.innerWidth - PICKER_W - 8)),
      top: up ? undefined : r.bottom + 6,
      bottom: up ? window.innerHeight - r.top + 6 : undefined,
      up,
    });
    setHi(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  }

  function commit(v: string) {
    setOpen(false);
    if (v !== value) onPick(v);
  }

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      const t = e.target as Node;
      if (!btnRef.current?.contains(t) && !menuRef.current?.contains(t)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      const n = options.length;
      switch (e.key) {
        case "Escape":
          setOpen(false);
          btnRef.current?.focus();
          break;
        case "ArrowDown":
          e.preventDefault();
          setHi((i) => (i + 1) % n);
          break;
        case "ArrowUp":
          e.preventDefault();
          setHi((i) => (i - 1 + n) % n);
          break;
        case "Home":
          e.preventDefault();
          setHi(0);
          break;
        case "End":
          e.preventDefault();
          setHi(n - 1);
          break;
        case "Enter":
        case " ":
          e.preventDefault();
          commit(options[hi].value);
          break;
      }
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, hi, options]);

  return (
    <>
      <button
        ref={btnRef}
        onClick={toggle}
        disabled={saving}
        title={title}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="group inline-flex items-center gap-1 rounded-full transition active:scale-95 disabled:opacity-60"
      >
        <Badge tone={current.tone} className="whitespace-nowrap px-2.5 py-1 text-[11px]">
          {saving ? "Đang lưu..." : current.label}
          <Ic
            d={<polyline points="6 9 12 15 18 9" />}
            size={11}
            className={`opacity-60 transition-transform duration-200 group-hover:opacity-100 ${open ? "rotate-180" : ""}`}
          />
        </Badge>
      </button>

      {mounted && createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={menuRef}
              role="listbox"
              aria-label={heading ?? title}
              {...menuMotion(pos.up)}
              style={{ position: "fixed", left: pos.left, top: pos.top, bottom: pos.bottom, width: PICKER_W, zIndex: 999999 }}
              className={`${MENU.panel} ${pos.up ? "origin-bottom" : "origin-top"}`}
            >
              {heading && <p className={MENU.heading}>{heading}</p>}
              {options.map((o, i) => {
                const active = o.value === value;
                return (
                  <motion.button
                    key={o.value}
                    role="option"
                    aria-selected={active}
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.025 * i, duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    onClick={() => commit(o.value)}
                    onMouseEnter={() => setHi(i)}
                    className={`${MENU.item} ${active ? MENU.itemActive : MENU.itemInactive} ${hi === i && !active ? MENU.itemHover : ""}`}
                  >
                    <span className={`h-2 w-2 rounded-full ${o.dot} ${active ? "ring-2 ring-cyan-400/30" : ""}`} />
                    <span className="flex-1">{o.label}</span>
                    {active && <Ic d={<polyline points="20 6 9 17 4 12" />} size={13} className="text-cyan-500 dark:text-cyan-300" />}
                  </motion.button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
