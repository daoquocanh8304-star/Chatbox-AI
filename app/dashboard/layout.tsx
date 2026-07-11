"use client";

import { SidebarProvider } from "@/FRONTEND/context/SidebarContext";
import { ShopProvider } from "@/FRONTEND/context/ShopContext";
import AppSidebar from "@/FRONTEND/components/layout/AppSidebar";
import AppHeader from "@/FRONTEND/components/layout/AppHeader";
import Backdrop from "@/FRONTEND/components/layout/Backdrop";
import DashboardContent from "@/FRONTEND/components/layout/DashboardContent";
import ShopSelector from "@/FRONTEND/components/layout/ShopSelector";
import Link from "next/link";
import { MotionConfig } from "motion/react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ShopProvider>
        <SidebarProvider>
          <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
            <AppSidebar />
            <Backdrop />
            <DashboardContent>
              <AppHeader />
              <div className="flex items-center gap-3 px-4 md:px-6 py-2.5 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900/60 dark:backdrop-blur">
                <span className="text-xs text-gray-400 dark:text-gray-500">Cửa hàng đang xem:</span>
                <ShopSelector />
                <Link href="/chon-cua-hang" className="group inline-flex items-center gap-1 text-xs font-medium text-brand-600 dark:text-cyan-300 hover:text-brand-700 dark:hover:text-cyan-200 ml-1 transition-colors">
                  Đổi cửa hàng
                  <span className="transition-transform group-hover:translate-x-0.5">→</span>
                </Link>
              </div>
              <main className="p-4 md:p-6">{children}</main>
            </DashboardContent>
          </div>
        </SidebarProvider>
      </ShopProvider>
    </MotionConfig>
  );
}
