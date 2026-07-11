"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useShop } from "@/FRONTEND/context/ShopContext";
import { useSidebar } from "@/FRONTEND/context/SidebarContext";
import { MENU, menuMotion } from "@/FRONTEND/components/ui/kit";

export default function SidebarShopWidget() {
  const { shops, selectedShopId } = useShop();
  const { isExpanded, isHovered, isMobileOpen } = useSidebar();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const expanded = isExpanded || isHovered || isMobileOpen;
  const current = shops.find((s) => s.id === selectedShopId);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    localStorage.removeItem("auth_token");
    router.push("/");
  }

  return (
    <div ref={ref} className="relative mt-auto mb-4">
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            {...menuMotion(true)}
            className={`${MENU.panel} absolute bottom-full left-0 z-50 mb-2 w-56 origin-bottom`}
          >
            <p className={MENU.heading}>{current?.name ?? "Cửa hàng"}</p>
            <motion.button
              role="menuitem"
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.025, duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => { setOpen(false); router.push("/chon-cua-hang"); }}
              className={`${MENU.item} !text-sm ${MENU.itemInactive} hover:bg-gray-100 dark:hover:bg-white/[0.06]`}
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></svg>
              </span>
              Đổi cửa hàng
            </motion.button>
            <div className={MENU.divider} />
            <motion.button
              role="menuitem"
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.05, duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={logout}
              className={`${MENU.item} !text-sm text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10`}
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-rose-50 text-rose-500 dark:bg-rose-500/10 dark:text-rose-400">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
              </span>
              Đăng xuất
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center gap-2.5 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-white/[0.03] hover:bg-gray-50 dark:hover:border-cyan-400/30 dark:hover:bg-white/[0.06] transition-all active:scale-[0.98] ${expanded ? "px-3 py-2.5" : "p-2 justify-center"}`}
        title={current?.name ?? "Cửa hàng"}
      >
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center flex-shrink-0 text-white shadow-sm shadow-cyan-500/30">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l1-5h16l1 5" /><path d="M5 9v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" /><path d="M9 22V12h6v10" /></svg>
        </div>
        {expanded && (
          <>
            <span className="flex-1 text-left text-sm font-medium text-gray-900 dark:text-white truncate">
              {current?.name ?? "Cửa hàng"}
            </span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="7 15 12 20 17 15" /><polyline points="7 9 12 4 17 9" /></svg>
          </>
        )}
      </button>
    </div>
  );
}
