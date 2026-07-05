"use client";
import { useSidebar } from "@/FRONTEND/context/SidebarContext";
import React from "react";

const DashboardContent: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isExpanded, isHovered } = useSidebar();
  const isWide = isExpanded || isHovered;

  return (
    <div
      className={`relative flex flex-1 flex-col overflow-y-auto overflow-x-hidden transition-all duration-300 ease-in-out ${
        isWide ? "lg:ml-[290px]" : "lg:ml-[90px]"
      }`}
    >
      {children}
    </div>
  );
};

export default DashboardContent;
