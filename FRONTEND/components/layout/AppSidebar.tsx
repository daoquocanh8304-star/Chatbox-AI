"use client";
import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useSidebar } from "@/FRONTEND/context/SidebarContext";
import {
  ChevronDownIcon,
  GridIcon,
  HorizontaLDots,
  PieChartIcon,
  BoxCubeIcon,
  PlugInIcon,
  ListIcon,
  TableIcon,
  UserCircleIcon,
  ChatIcon,
  BoltIcon,
  GroupIcon,
  DollarLineIcon,
  BoxIcon,
  LockIcon,
} from "@/FRONTEND/icons/index";
import { LogoMark } from "@/FRONTEND/components/common/BrandLogo";
import SidebarShopWidget from "./SidebarShopWidget";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: { name: string; path: string }[];
};

const navSections: { label: string; items: NavItem[] }[] = [
  {
    label: "Tổng quan",
    items: [
      { icon: <GridIcon />, name: "Trang chủ", path: "/dashboard" },
      { icon: <PieChartIcon />, name: "Báo cáo", path: "/dashboard/bao-cao" },
    ],
  },
  {
    label: "Trung tâm AI",
    items: [
      { icon: <ChatIcon />, name: "Hội thoại", path: "/dashboard/hoi-thoai" },
      { icon: <BoltIcon />, name: "Nhân viên AI", path: "/dashboard/nhan-vien-ai" },
      { icon: <BoxCubeIcon />, name: "AI Landing Pages", path: "/dashboard/ai-landing-pages" },
      { icon: <PlugInIcon />, name: "AI Website", path: "/dashboard/ai-website" },
    ],
  },
  {
    label: "Quản lý bán hàng",
    items: [
      { icon: <DollarLineIcon />, name: "Đơn hàng", path: "/dashboard/don-hang" },
      { icon: <GroupIcon />, name: "Khách hàng", path: "/dashboard/khach-hang" },
      { icon: <BoxIcon />, name: "Sản phẩm", path: "/dashboard/san-pham" },
    ],
  },
  {
    label: "Quản lý cửa hàng",
    items: [
      { icon: <GridIcon />, name: "Danh sách cửa hàng", path: "/dashboard/cua-hang" },
      { icon: <ListIcon />, name: "Quản lý Tags", path: "/dashboard/quan-ly-tags" },
      { icon: <UserCircleIcon />, name: "Nhân viên", path: "/dashboard/nhan-vien" },
      { icon: <TableIcon />, name: "Cài đặt cửa hàng", path: "/dashboard/cai-dat-cua-hang" },
    ],
  },
  {
    label: "Cấu hình & Kết nối",
    items: [
      { icon: <PlugInIcon />, name: "Kết nối đa kênh", path: "/dashboard/ket-noi-da-kenh" },
      { icon: <LockIcon />, name: "API Keys", path: "/dashboard/api-keys" },
      { icon: <DollarLineIcon />, name: "Gói dịch vụ", path: "/dashboard/goi-dich-vu" },
    ],
  },
];

/* Thanh accent trượt giữa các mục — dùng layoutId để Motion tự animate khi đổi route. */
function ActiveIndicator() {
  return (
    <motion.span
      layoutId="sidebar-active-bar"
      aria-hidden
      className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-gradient-to-b from-blue-400 to-cyan-300"
      transition={{ type: "spring", stiffness: 400, damping: 34 }}
    />
  );
}

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const pathname = usePathname();
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const isActive = useCallback(
    (path: string) => {
      if (path === "/dashboard") return pathname === "/dashboard";
      return pathname.startsWith(path);
    },
    [pathname]
  );

  const isExpectedToShow = isExpanded || isHovered || isMobileOpen;

  useEffect(() => {
    if (openSubmenu !== null) {
      const key = openSubmenu;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prev) => ({
          ...prev,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (key: string) => {
    setOpenSubmenu((prev) => (prev === key ? null : key));
  };

  const renderNavItem = (item: NavItem, sectionIdx: number, itemIdx: number) => {
    const key = `${sectionIdx}-${itemIdx}`;

    if (item.subItems) {
      const isOpen = openSubmenu === key;
      return (
        <li key={key}>
          <button
            onClick={() => handleSubmenuToggle(key)}
            className={`menu-item group ${isOpen ? "menu-item-active" : "menu-item-inactive"} cursor-pointer ${!isExpectedToShow ? "lg:justify-center" : "lg:justify-start"}`}
          >
            <span className={isOpen ? "menu-item-icon-active" : "menu-item-icon-inactive"}>
              {item.icon}
            </span>
            {isExpectedToShow && <span className="menu-item-text">{item.name}</span>}
            {isExpectedToShow && (
              <ChevronDownIcon
                className={`ml-auto w-5 h-5 transition-transform duration-200 ${isOpen ? "rotate-180 text-cyan-300" : ""}`}
              />
            )}
          </button>
          {item.subItems && isExpectedToShow && (
            <div
              ref={(el) => { subMenuRefs.current[key] = el; }}
              className="overflow-hidden transition-all duration-300"
              style={{ height: isOpen ? `${subMenuHeight[key]}px` : "0px" }}
            >
              <ul className="mt-2 space-y-1 ml-9">
                {item.subItems.map((sub) => (
                  <li key={sub.path}>
                    <Link
                      href={sub.path}
                      className={`menu-dropdown-item ${isActive(sub.path) ? "menu-dropdown-item-active" : "menu-dropdown-item-inactive"}`}
                    >
                      {sub.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      );
    }

    if (item.path) {
      const active = isActive(item.path);
      return (
        <li key={key}>
          <Link
            href={item.path}
            className={`menu-item group ${active ? "menu-item-active" : "menu-item-inactive"} ${!isExpectedToShow ? "lg:justify-center" : "lg:justify-start"}`}
          >
            {active && <ActiveIndicator />}
            <span
              className={`grid h-6 w-6 place-items-center transition-transform duration-200 group-hover:scale-110 ${active ? "menu-item-icon-active" : "menu-item-icon-inactive"}`}
            >
              {item.icon}
            </span>
            {isExpectedToShow && <span className="menu-item-text">{item.name}</span>}
          </Link>
        </li>
      );
    }

    return null;
  };

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-gray-200
        ${isExpanded || isMobileOpen ? "w-[290px]" : isHovered ? "w-[290px]" : "w-[90px]"}
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Quầng sáng cyan mờ ở đỉnh sidebar — gợi lại aurora của landing */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-40 hidden dark:block bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,rgba(34,211,238,0.10),transparent_70%)]"
      />

      {/* Logo */}
      <div className={`relative py-8 flex ${!isExpectedToShow ? "lg:justify-center" : "justify-start"}`}>
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="drop-shadow-[0_4px_14px_rgba(34,211,238,0.25)]">
            <LogoMark size={36} />
          </span>
          {isExpectedToShow && (
            <span className="font-bold text-gray-900 dark:text-white text-lg tracking-tight">
              Chat<span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">AI</span>
            </span>
          )}
        </Link>
      </div>

      {/* Nav */}
      <div className="relative flex-1 flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar">
        <nav className="mb-6">
          <div className="flex flex-col gap-6">
            {navSections.map((section, sectionIdx) => (
              <motion.div
                key={section.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.04 * sectionIdx, ease: [0.16, 1, 0.3, 1] }}
              >
                <h2 className={`mb-3 text-xs uppercase tracking-wider flex leading-[20px] text-gray-400 dark:text-gray-500 ${!isExpectedToShow ? "lg:justify-center" : "justify-start"}`}>
                  {isExpectedToShow ? section.label : <HorizontaLDots />}
                </h2>
                <ul className="flex flex-col gap-1.5">
                  {section.items.map((item, itemIdx) =>
                    renderNavItem(item, sectionIdx, itemIdx)
                  )}
                </ul>
              </motion.div>
            ))}
          </div>
        </nav>
      </div>

      {/* Cửa hàng hiện tại + Đổi cửa hàng / Đăng xuất */}
      <SidebarShopWidget />
    </aside>
  );
};

export default AppSidebar;
