"use client";

import { useState, useEffect } from "react";

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  company?: string | null;
  phone?: string | null;
  address?: string | null;
  avatar?: string | null;
  plan?: string | null;
  created_at: string;
}

const USER_UPDATED_EVENT = "chatai:user-updated";

/** Gọi sau khi sửa hồ sơ thành công để mọi nơi đang dùng useCurrentUser
 *  (header, sidebar...) cập nhật ngay, không cần reload trang. */
export function broadcastUserUpdate(user: CurrentUser) {
  window.dispatchEvent(new CustomEvent<CurrentUser>(USER_UPDATED_EVENT, { detail: user }));
}

export function useCurrentUser() {
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    if (token) {
      fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json())
        .then((data) => { if (data.user) setUser(data.user); })
        .catch(() => {});
    }

    function onUpdated(e: Event) {
      setUser((e as CustomEvent<CurrentUser>).detail);
    }
    window.addEventListener(USER_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(USER_UPDATED_EVENT, onUpdated);
  }, []);

  return user;
}
