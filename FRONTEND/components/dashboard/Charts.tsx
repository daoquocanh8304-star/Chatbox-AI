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

/* Đường cong monotone cubic (Fritsch–Carlson) — KHÔNG bao giờ vọt quá dữ liệu,
   nên đường hội thoại không lõm xuống dưới trục 0 quanh các đỉnh nhọn. */
function monotonePath(pts: { x: number; y: number }[]) {
  const n = pts.length;
  if (n < 2) return "";
  if (n === 2) return `M ${pts[0].x},${pts[0].y} L ${pts[1].x},${pts[1].y}`;

  const dx: number[] = [], dy: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1].x - pts[i].x;
    dy[i] = pts[i + 1].y - pts[i].y;
    m[i] = dy[i] / dx[i];
  }
  const t: number[] = new Array(n);
  t[0] = m[0];
  t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1] * m[i] <= 0) {
      t[i] = 0; // đổi chiều → tiếp tuyến phẳng, chặn overshoot
    } else {
      const w1 = 2 * dx[i] + dx[i - 1];
      const w2 = dx[i] + 2 * dx[i - 1];
      t[i] = (w1 + w2) / (w1 / m[i - 1] + w2 / m[i]);
    }
  }
  let d = `M ${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i];
    const c1x = pts[i].x + h / 3, c1y = pts[i].y + (t[i] * h) / 3;
    const c2x = pts[i + 1].x - h / 3, c2y = pts[i + 1].y - (t[i + 1] * h) / 3;
    d += ` C ${c1x},${c1y} ${c2x},${c2y} ${pts[i + 1].x},${pts[i + 1].y}`;
  }
  return d;
}

/* Làm tròn trần trục Y về mốc "đẹp" (5, 10, 20, 50…) để nhãn giá trị gọn. */
function niceCeil(v: number) {
  if (v <= 5) return 5;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const nrm = v / pow;
  const step = nrm <= 1 ? 1 : nrm <= 2 ? 2 : nrm <= 5 ? 5 : 10;
  return step * pow;
}

export interface TrendPoint { label: string; conversations: number; messages: number }

/* ---------- Biểu đồ xu hướng ----------
   Cột "tin nhắn" làm nền ngữ cảnh (mờ), đường "hội thoại" là nhân vật chính.
   Một trục Y chung (không dual-axis), nhãn giá trị bên trái, hover crosshair. */
export function TrendChart({ data }: { data: TrendPoint[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const H = 262;
  const padT = 18, padB = 28, padL = 34, padR = 14;
  const plotH = H - padT - padB;
  const plotW = Math.max(width - padL - padR, 1);
  const n = Math.max(data.length, 1);
  const stepX = plotW / Math.max(n - 1, 1);
  const baseY = padT + plotH;

  // Thang đo THẬT dùng chung: đỉnh = max của cả tin nhắn và hội thoại, làm tròn đẹp.
  const rawMax = Math.max(1, ...data.map((d) => Math.max(d.conversations, d.messages)));
  const axisMax = niceCeil(rawMax);
  const ticks = [0, axisMax / 2, axisMax];

  const x = (i: number) => padL + i * stepX;
  const y = (v: number) => baseY - (v / axisMax) * plotH;

  const pts = data.map((d, i) => ({ x: x(i), y: y(d.conversations) }));
  const linePath = monotonePath(pts);
  const areaPath = pts.length
    ? `${linePath} L ${pts[pts.length - 1].x},${baseY} L ${pts[0].x},${baseY} Z`
    : "";
  const barW = Math.min(11, Math.max(3, stepX * 0.42));
  const last = pts[pts.length - 1];
  // Nhãn ngày thích ứng: ít ngày hiện hết, nhiều ngày thưa ra cho gọn.
  const labelStep = n <= 8 ? 1 : n <= 16 ? 2 : Math.ceil(n / 10);

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height: H }}>
      <svg width={width} height={H} className="overflow-visible">
        <defs>
          <linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="trendLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
          <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.35" />
          </linearGradient>
        </defs>

        {/* lưới ngang nét đứt mảnh + nhãn giá trị trục Y (ink xám, không dùng màu series) */}
        {ticks.map((tv, ti) => {
          const gy = y(tv);
          return (
            <g key={tv}>
              <line x1={padL} x2={width - padR} y1={gy} y2={gy}
                stroke="currentColor" strokeDasharray={ti === 0 ? undefined : "3 5"}
                className={ti === 0 ? "text-gray-200 dark:text-white/12" : "text-gray-100 dark:text-white/8"} strokeWidth={1} />
              <text x={padL - 8} y={gy + 3} textAnchor="end"
                className="fill-gray-400 dark:fill-gray-500" fontSize={10}>
                {Math.round(tv)}
              </text>
            </g>
          );
        })}

        {/* cột = tin nhắn — nền ngữ cảnh mờ, nổi lên khi hover */}
        {data.map((d, i) => {
          const h = baseY - y(d.messages);
          if (h <= 0) return null;
          return (
            <rect key={i} x={x(i) - barW / 2} y={y(d.messages)} width={barW} height={h} rx={3}
              fill="url(#barGrad)" opacity={hover === i ? 0.85 : 0.34}
              className="transition-opacity duration-150"
              style={{ transformBox: "fill-box", transformOrigin: "bottom", animation: `bar-grow 0.6s ease-out ${i * 16}ms both` }} />
          );
        })}

        {/* vùng nền dưới đường */}
        {areaPath && <path d={areaPath} fill="url(#trendArea)" style={{ animation: "area-in 1.2s ease-out 0.3s both" }} />}

        {/* đường = hội thoại (crisp, không glow) */}
        {linePath && (
          <path d={linePath} fill="none" stroke="url(#trendLine)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"
            pathLength={1}
            style={{ strokeDasharray: 1, strokeDashoffset: 1, animation: "dash-draw 1.3s ease-out forwards" } as React.CSSProperties} />
        )}

        {/* điểm neo cuối đường — mỏ neo cho mắt ("hiện tại") */}
        {last && (
          <circle cx={last.x} cy={last.y} r={3.5} fill="#22d3ee" stroke="#0b1220" strokeWidth={2}
            style={{ animation: "area-in 0.6s ease-out 1.2s both" }} />
        )}

        {/* crosshair + điểm khi hover */}
        {hover !== null && pts[hover] && (
          <g>
            <line x1={pts[hover].x} x2={pts[hover].x} y1={padT} y2={baseY}
              stroke="#22d3ee" strokeWidth={1} strokeDasharray="4 4" opacity={0.45} />
            <circle cx={pts[hover].x} cy={pts[hover].y} r={5.5} fill="#fff" stroke="#22d3ee" strokeWidth={2.5}
              className="drop-shadow-[0_1px_3px_rgba(34,211,238,0.5)]" />
          </g>
        )}

        {/* nhãn ngày (thích ứng) */}
        {data.map((d, i) =>
          i % labelStep === 0 || i === n - 1 ? (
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
            const i = Math.round((px - padL) / stepX);
            setHover(Math.max(0, Math.min(n - 1, i)));
          }}
          onMouseLeave={() => setHover(null)} />
      </svg>

      {/* tooltip card */}
      {hover !== null && data[hover] && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-xl border border-gray-200 bg-white/95 px-3 py-2 text-[11px] shadow-lg backdrop-blur dark:border-white/10 dark:bg-gray-900/95"
          style={{ left: Math.min(Math.max(x(hover), 66), width - 66), top: 4 }}>
          <div className="mb-1.5 font-semibold text-gray-500 dark:text-gray-400">Ngày {data[hover].label}</div>
          <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-200"><span className="inline-block h-2 w-2 rounded-full bg-[#3b82f6]" />Tin nhắn <b className="ml-auto pl-3 tabular-nums">{data[hover].messages}</b></div>
          <div className="mt-0.5 flex items-center gap-1.5 text-gray-700 dark:text-gray-200"><span className="inline-block h-2 w-2 rounded-full bg-[#22d3ee]" />Hội thoại <b className="ml-auto pl-3 tabular-nums">{data[hover].conversations}</b></div>
        </div>
      )}
    </div>
  );
}

/* ---------- Phân tích theo giờ (bars CSS) ----------
   Track mờ phía sau + cột bo tròn; giờ cao điểm tô cyan, còn lại xanh dịu. */
export function HourlyChart({ data }: { data: { hour: number; count: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.count));
  const peak = data.reduce((b, d) => (d.count > b.count ? d : b), { hour: -1, count: 0 });

  return (
    <div className="relative flex h-36 items-end gap-[3px]">
      {data.map((d) => {
        const isPeak = d.count > 0 && d.hour === peak.hour;
        const isHover = hover === d.hour;
        return (
          <div
            key={d.hour}
            className="group relative flex h-full flex-1 items-end"
            onMouseEnter={() => setHover(d.hour)}
            onMouseLeave={() => setHover(null)}
          >
            {/* track mờ */}
            <div aria-hidden className="absolute inset-x-0 bottom-0 top-0 rounded-md bg-gray-50 opacity-0 transition-opacity group-hover:opacity-100 dark:bg-white/[0.03]" />
            {/* cột */}
            <div
              className={`relative w-full rounded-md transition-all duration-150 ${
                isPeak
                  ? "bg-gradient-to-t from-cyan-500 to-cyan-300 shadow-sm shadow-cyan-500/30"
                  : isHover
                    ? "bg-gradient-to-t from-blue-500 to-cyan-400"
                    : "bg-gradient-to-t from-blue-500/50 to-blue-400/40 dark:from-blue-500/40 dark:to-cyan-400/25"
              }`}
              style={{
                height: `${(d.count / max) * 100}%`,
                minHeight: d.count > 0 ? 4 : 2,
                transformOrigin: "bottom",
                animation: `bar-grow 0.5s ease-out ${d.hour * 12}ms both`,
              }}
            />
            {/* tooltip khi hover */}
            {isHover && (
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg border border-gray-200 bg-white/95 px-2 py-1 text-[10px] font-medium text-gray-700 shadow-md backdrop-blur dark:border-white/10 dark:bg-gray-900/95 dark:text-gray-200">
                {String(d.hour).padStart(2, "0")}h · <b className="tabular-nums">{d.count}</b> hội thoại
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Vòng tỷ lệ chuyển đổi ---------- */
export function ConversionDonut({ success, total }: { success: number; total: number }) {
  const frac = total > 0 ? success / total : 0;
  const pct = Math.round(frac * 1000) / 10;
  const R = 54, SW = 13, C = 2 * Math.PI * R;
  const [off, setOff] = useState(C);
  useEffect(() => {
    const id = requestAnimationFrame(() => setOff(C * (1 - frac)));
    return () => cancelAnimationFrame(id);
  }, [frac, C]);

  return (
    <div className="relative grid place-items-center" style={{ width: 144, height: 144 }}>
      <svg width={144} height={144} className="-rotate-90">
        <defs>
          <linearGradient id="donutGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        {/* track */}
        <circle cx={72} cy={72} r={R} fill="none" strokeWidth={SW} className="stroke-gray-100 dark:stroke-white/[0.06]" />
        {/* arc */}
        <circle cx={72} cy={72} r={R} fill="none" strokeWidth={SW} stroke="url(#donutGrad)" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={off}
          className="drop-shadow-[0_2px_6px_rgba(34,211,238,0.35)]"
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(0.22,1,0.36,1)" }} />
      </svg>
      <div className="absolute flex flex-col items-center">
        <AnimatedNumber value={pct} format={(n) => `${n}%`} className="text-[26px] font-bold tracking-tight text-gray-900 dark:text-white" />
        <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-gray-400 dark:text-gray-500">chốt đơn</span>
      </div>
    </div>
  );
}
