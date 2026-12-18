"use client";
import { useId, useState } from "react";

export type Point = { label: string; value: number };
type Tone = "emerald" | "rose" | "sky" | "amber";
const TONE: Record<Tone, string> = {
  emerald: "#10b981",
  rose: "#f43f5e",
  sky: "#0ea5e9",
  amber: "#f59e0b",
};

export default function MetricCard({
  title,
  value,
  sub,
  data,
  tone = "sky",
}: {
  title: string;
  value: string | number;
  sub?: string;
  data: Point[];
  tone?: Tone;
}) {
  const gid = `g${useId().replace(/:/g, "")}`;
  const [hover, setHover] = useState<number | null>(null);
  const color = TONE[tone];
  const n = data.length;
  const vals = data.map((d) => d.value);
  const max = n ? Math.max(...vals) : 0;
  const min = n ? Math.min(...vals) : 0;
  const range = max - min || 1;
  const avg = n ? Math.round(vals.reduce((a, b) => a + b, 0) / n) : 0;
  const xy = (i: number) => {
    const x = n > 1 ? (i / (n - 1)) * 100 : 0;
    const y = 34 - ((vals[i] - min) / range) * 28;
    return [x, y] as const;
  };
  const line = data
    .map((_, i) => {
      const [x, y] = xy(i);
      return `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
  const area = `${line} L100,40 L0,40 Z`;
  const active = hover !== null ? data[hover] : null;

  return (
    <div className="relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="px-5 pt-4">
        <div className="text-sm font-medium text-muted-foreground">{title}</div>
        <div className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">
          {active ? active.value : value}
        </div>
        <div className="mt-1 h-4 text-xs text-muted-foreground">
          {active ? active.label : sub}
        </div>
      </div>
      {n >= 2 ? (
        <svg
          viewBox="0 0 100 40"
          preserveAspectRatio="none"
          className="mt-2 h-20 w-full cursor-crosshair"
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const i = Math.round(((e.clientX - r.left) / r.width) * (n - 1));
            setHover(Math.max(0, Math.min(n - 1, i)));
          }}
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.35" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${gid})`} />
          <path d={line} fill="none" stroke={color} strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
          {hover !== null && (
            <line x1={xy(hover)[0]} x2={xy(hover)[0]} y1="0" y2="40" stroke={color} strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0.5" />
          )}
        </svg>
      ) : (
        <div className="h-20" />
      )}
      <div className="flex items-center gap-2 border-t px-5 py-2.5 text-xs text-muted-foreground">
        <span><b className="text-foreground/80">{max}</b> peak</span>·
        <span><b className="text-foreground/80">{min}</b> low</span>·
        <span><b className="text-foreground/80">{avg}</b> avg</span>
      </div>
    </div>
  );
}
