"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import DemoWidget from "./DemoWidget";

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    if (!token) { router.replace("/"); return; }
    fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((data) => { if (!data.user) router.replace("/"); })
      .catch(() => router.replace("/"));
  }, [router]);

  return (
    <>
      {children}
      <DemoWidget />
    </>
  );
}
