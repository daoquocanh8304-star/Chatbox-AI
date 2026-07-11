"use client";
import type React from "react";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MENU, menuMotion } from "@/FRONTEND/components/ui/kit";

interface DropdownProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

/* Panel nền cho các menu trên header (avatar, thông báo).
 * Chất liệu + motion lấy từ hệ MENU trong kit để đồng bộ với mọi dropdown khác:
 * glass mờ, spring pop, đóng bằng click-ngoài hoặc Esc. */
export const Dropdown: React.FC<DropdownProps> = ({
  isOpen,
  onClose,
  children,
  className = "",
}) => {
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        !(event.target as HTMLElement).closest(".dropdown-toggle")
      ) {
        onClose();
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={dropdownRef}
          {...menuMotion()}
          className={`${MENU.panel} absolute right-0 z-40 mt-2 origin-top-right ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
