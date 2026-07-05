"use client";

import { SidebarProvider } from "@/FRONTEND/context/SidebarContext";
import { ShopProvider } from "@/FRONTEND/context/ShopContext";
import AppSidebar from "@/FRONTEND/components/layout/AppSidebar";
import AppHeader from "@/FRONTEND/components/layout/AppHeader";
import Backdrop from "@/FRONTEND/components/layout/Backdrop";
import DashboardContent from "@/FRONTEND/components/layout/DashboardContent";
import ShopSelector from "@/FRONTEND/components/layout/ShopSelector";
import Link from "next/link";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <ShopProvider>
      <SidebarProvider>
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
          <AppSidebar />
          <Backdrop />
          <DashboardContent>
            <AppHeader />
            <div className="flex items-center gap-3 px-4 md:px-6 py-2.5 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
              <span className="text-xs text-gray-400 dark:text-gray-500">Cửa hàng đang xem:</span>
              <ShopSelector />
              <Link href="/chon-cua-hang" className="text-xs text-blue-600 dark:text-blue-400 font-medium hover:underline ml-1">
                Đổi cửa hàng →
              </Link>
            </div>
            <main className="p-4 md:p-6">{children}</main>
          </DashboardContent>
        </div>
      </SidebarProvider>
    </ShopProvider>
  );
}
