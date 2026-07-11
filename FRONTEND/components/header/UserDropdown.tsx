"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Dropdown } from "@/FRONTEND/components/ui/dropdown/Dropdown";
import { useCurrentUser } from "@/FRONTEND/hooks/use-current-user";
import { MENU, Ic } from "@/FRONTEND/components/ui/kit";

const IC = {
  user: (<><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>),
  logout: (<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></>),
  chevron: <polyline points="6 9 12 15 18 9" />,
};

export default function UserDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const user = useCurrentUser();

  function toggleDropdown(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    setIsOpen((prev) => !prev);
  }

  function closeDropdown() {
    setIsOpen(false);
  }

  async function handleLogout() {
    setLoading(true);
    await fetch("/api/auth/logout", { method: "POST" });
    localStorage.removeItem("auth_token");
    router.push("/");
  }

  const initial = user?.name?.charAt(0).toUpperCase() ?? "?";

  const avatar = (size: string, text: string) => (
    <span className={`${size} overflow-hidden rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 ring-2 ring-white/10 shadow-sm shadow-cyan-500/25 flex items-center justify-center font-bold text-white ${text}`}>
      {user?.avatar ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src={user.avatar} alt={user.name} className="h-full w-full object-cover" />
      ) : (
        initial
      )}
    </span>
  );

  return (
    <div className="relative">
      <button
        onClick={toggleDropdown}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="dropdown-toggle flex items-center rounded-full text-gray-700 transition active:scale-95 dark:text-gray-300"
      >
        <span className="mr-3">{avatar("h-11 w-11", "text-lg")}</span>
        <span className="mr-1 hidden font-medium text-theme-sm lg:block">
          {user?.name ?? "..."}
        </span>
        <Ic d={IC.chevron} size={16} className={`text-gray-500 transition-transform duration-200 dark:text-gray-400 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      <Dropdown isOpen={isOpen} onClose={closeDropdown} className="mt-[17px] w-[264px]">
        {/* Khối nhận diện tài khoản */}
        <div className="flex items-center gap-3 rounded-lg px-2.5 py-2.5">
          {avatar("h-10 w-10 shrink-0", "text-base")}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-800 dark:text-white">{user?.name ?? ""}</p>
            <p className="truncate text-xs text-gray-500 dark:text-gray-400">{user?.email ?? ""}</p>
          </div>
        </div>

        <div className={MENU.divider} />

        <Link
          href="/dashboard/ho-so"
          onClick={closeDropdown}
          className={`${MENU.item} !text-sm ${MENU.itemInactive} hover:bg-gray-100 dark:hover:bg-white/[0.06]`}
        >
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400">
            <Ic d={IC.user} size={13} />
          </span>
          Hồ sơ cá nhân
        </Link>

        <div className={MENU.divider} />

        <button
          onClick={handleLogout}
          disabled={loading}
          className={`${MENU.item} !text-sm text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:text-rose-400 dark:hover:bg-rose-500/10`}
        >
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-rose-50 text-rose-500 dark:bg-rose-500/10 dark:text-rose-400">
            <Ic d={IC.logout} size={13} />
          </span>
          {loading ? "Đang xuất..." : "Đăng xuất"}
        </button>
      </Dropdown>
    </div>
  );
}
