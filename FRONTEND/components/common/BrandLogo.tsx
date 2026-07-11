import React from "react";

/* Bong bóng hội thoại + tia AI — đồng bộ với logo landing page (app/page.tsx, app/icon.svg). */
export function LogoMark({ size = 32 }: { size?: number }) {
  const gid = React.useId();
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b82f6" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill={`url(#${gid})`} />
      <path
        d="M46 38a4 4 0 0 1-4 4H27l-9 8V18a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4z"
        fill="none"
        stroke="#fff"
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d="M32 19.5l2.4 5.1 5.1 2.4-5.1 2.4-2.4 5.1-2.4-5.1-5.1-2.4 5.1-2.4z" fill="#fff" />
    </svg>
  );
}

export function LogoWordmark({
  size = 32,
  textCls = "text-lg",
  className = "",
}: {
  size?: number;
  textCls?: string;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} />
      <span className={`font-bold text-gray-900 dark:text-white tracking-tight ${textCls}`}>
        Chat
        <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">AI</span>
      </span>
    </span>
  );
}
