"use client";

import { useEffect, useRef, useState } from "react";

/* ---------- Đếm số tăng dần (count-up) ---------- */
export function AnimatedNumber({
  value,
  duration = 900,
  format,
  className,
}: {
  value: number;
  duration?: number;
  format?: (n: number) => string;
  className?: string;
}) {
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    const from = fromRef.current;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min((t - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
      setDisplay(from + (value - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  const n = Math.round(display);
  return <span className={className}>{format ? format(n) : n.toLocaleString("vi-VN")}</span>;
}

/* ---------- Đo bề rộng container (responsive SVG) ---------- */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(720);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver((entries) => {
      const cw = entries[0]?.contentRect.width;
      if (cw) setW(cw);
    });
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/* Đường cong mượt (Catmull-Rom → Bézier) */
function smoothPath(pts: { x: number; y: number }[]) {
  if (pts.length < 2) return "";
  let d = `M ${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x},${c1y} ${c2x},${c2y} ${p2.x},${p2.y}`;
  }
  return d;
}

export interface TrendPoint { label: string; conversations: number; messages: number }

/* ---------- Biểu đồ xu hướng (bars tin nhắn + line hội thoại) ---------- */
export function TrendChart({ data }: { data: TrendPoint[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const H = 250;
  const padT = 16, padB = 26, padX = 10;
  const plotH = H - padT - padB;
  const n = Math.max(data.length, 1);
  const stepX = (width - padX * 2) / Math.max(n - 1, 1);
  const maxConv = Math.max(1, ...data.map((d) => d.conversations));
  const maxMsg = Math.max(1, ...data.map((d) => d.messages));

  const x = (i: number) => padX + i * stepX;
  const yConv = (v: number) => padT + plotH - (v / maxConv) * plotH;

  const pts = data.map((d, i) => ({ x: x(i), y: yConv(d.conversations) }));
  const linePath = smoothPath(pts);
  const areaPath = pts.length
    ? `${linePath} L ${pts[pts.length - 1].x},${padT + plotH} L ${pts[0].x},${padT + plotH} Z`
    : "";
  const barW = Math.min(14, Math.max(3, stepX * 0.45));

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height: H }}>
      <svg width={width} height={H} className="overflow-visible">
        <defs>
          <linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#12b76a" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#12b76a" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7592ff" />
            <stop offset="100%" stopColor="#465fff" stopOpacity="0.5" />
          </linearGradient>
          <filter id="lineGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* lưới ngang */}
        {[0, 0.5, 1].map((g) => (
          <line key={g} x1={padX} x2={width - padX} y1={padT + plotH * g} y2={padT + plotH * g}
            stroke="currentColor" className="text-gray-100 dark:text-gray-800" strokeWidth={1} />
        ))}

        {/* bars = tin nhắn */}
        {data.map((d, i) => {
          const h = (d.messages / maxMsg) * plotH * 0.85;
          return (
            <rect key={i} x={x(i) - barW / 2} y={padT + plotH - h} width={barW} height={h} rx={2}
              fill="url(#barGrad)" opacity={hover === null || hover === i ? 0.9 : 0.4}
              style={{ transformBox: "fill-box", transformOrigin: "bottom", animation: `bar-grow 0.6s ease-out ${i * 18}ms both` }} />
          );
        })}

        {/* vùng nền dưới line */}
        {areaPath && <path d={areaPath} fill="url(#trendArea)" style={{ animation: "area-in 1.2s ease-out 0.3s both" }} />}

        {/* line = hội thoại */}
        {linePath && (
          <path d={linePath} fill="none" stroke="#12b76a" strokeWidth={2.5} strokeLinecap="round"
            pathLength={1} filter="url(#lineGlow)"
            style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: "dash-draw 1.3s ease-out forwards" } as React.CSSProperties} />
        )}

        {/* guide + điểm khi hover */}
        {hover !== null && pts[hover] && (
          <g>
            <line x1={pts[hover].x} x2={pts[hover].x} y1={padT} y2={padT + plotH}
              stroke="#12b76a" strokeWidth={1} strokeDasharray="4 4" opacity={0.5} />
            <circle cx={pts[hover].x} cy={pts[hover].y} r={5} fill="#fff" stroke="#12b76a" strokeWidth={2.5} />
          </g>
        )}

        {/* nhãn ngày (cách quãng) */}
        {data.map((d, i) =>
          i % 3 === 0 ? (
            <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="fill-gray-400 dark:fill-gray-500" fontSize={10}>
              {d.label}
            </text>
          ) : null
        )}

        {/* lớp bắt chuột */}
        <rect x={0} y={0} width={width} height={H} fill="transparent"
          onMouseMove={(e) => {
            const rect = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
            const px = e.clientX - rect.left;
            const i = Math.round((px - padX) / stepX);
            setHover(Math.max(0, Math.min(n - 1, i)));
          }}
          onMouseLeave={() => setHover(null)} />
      </svg>

      {/* tooltip */}
      {hover !== null && data[hover] && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-xl bg-gray-900/95 px-3 py-2 text-[11px] text-white shadow-xl backdrop-blur"
          style={{ left: Math.min(Math.max(x(hover), 60), width - 60), top: 6 }}>
          <div className="font-semibold text-gray-300">Ngày {data[hover].label}</div>
          <div className="mt-1 flex items-center gap-1.5"><span className="inline-block h-2 w-2 rounded-full bg-[#465fff]" />Tin nhắn: <b>{data[hover].messages}</b></div>
          <div className="flex items-center gap-1.5"><span className="inline-block h-2 w-2 rounded-full bg-[#12b76a]" />Hội thoại: <b>{data[hover].conversations}</b></div>
        </div>
      )}
    </div>
  );
}

/* ---------- Phân tích theo giờ (bars CSS) ---------- */
export function HourlyChart({ data }: { data: { hour: number; count: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <div className="flex h-36 items-end gap-[3px]">
      {data.map((d) => (
        <div key={d.hour} className="group relative flex-1" title={`${d.hour}h: ${d.count}`}>
          <div
            className="w-full rounded-t bg-gradient-to-t from-brand-200 to-brand-500 transition-colors group-hover:from-brand-400 group-hover:to-brand-600 dark:from-brand-500/40"
            style={{
              height: `${(d.count / max) * 100}%`,
              minHeight: 3,
              transformOrigin: "bottom",
              animation: `bar-grow 0.5s ease-out ${d.hour * 12}ms both`,
            }}
          />
        </div>
      ))}
    </div>
  );
}

/* ---------- Vòng tỷ lệ chuyển đổi ---------- */
export function ConversionDonut({ success, total }: { success: number; total: number }) {
  const frac = total > 0 ? success / total : 0;
  const pct = Math.round(frac * 1000) / 10;
  const R = 52, C = 2 * Math.PI * R;
  const [off, setOff] = useState(C);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOff(C * (1 - frac)));
    return () => cancelAnimationFrame(id);
  }, [frac, C]);

  return (
    <div className="relative grid place-items-center" style={{ width: 140, height: 140 }}>
      <svg width={140} height={140} className="-rotate-90">
        <defs>
          <linearGradient id="donutGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fd853a" />
            <stop offset="100%" stopColor="#f79009" />
          </linearGradient>
        </defs>
        <circle cx={70} cy={70} r={R} fill="none" strokeWidth={12} className="stroke-gray-100 dark:stroke-gray-800" />
        <circle cx={70} cy={70} r={R} fill="none" strokeWidth={12} stroke="url(#donutGrad)" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={off} style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(0.22,1,0.36,1)" }} />
      </svg>
      <div className="absolute flex flex-col items-center">
        <AnimatedNumber value={pct} format={(n) => `${n}%`} className="text-2xl font-bold text-gray-900 dark:text-white" />
        <span className="text-[10px] text-gray-400">chuyển đổi</span>
      </div>
    </div>
  );
}
