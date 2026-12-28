"use client";

import { useEffect, useRef, useState } from "react";
import { formatInt } from "@/lib/format";

export interface ChartPoint {
  label: string;
  value: number;
}

/** Passo "redondo" (1, 2, 5 x 10^n) para no máximo 4 a 5 marcas no eixo. */
function niceStep(max: number) {
  const raw = Math.max(max / 4, 1);
  const pow = 10 ** Math.floor(Math.log10(raw));
  const f = raw / pow;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow;
}

/**
 * Série diária em linha reta de 2px, sem preenchimento e sem pontos. Série vazia é desenhada:
 * a linha de zero fica no eixo e a escala continua legível (0 a 4).
 */
export function TimeSeries({ points, label }: { points: ChartPoint[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 560, h: 176 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize({ w: Math.max(240, Math.round(el.clientWidth)), h: Math.max(176, Math.round(el.clientHeight)) });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { w, h: H } = size;
  const m = { t: 8, r: 8, b: 26, l: 30 };
  const n = points.length;
  const max = Math.max(0, ...points.map((p) => p.value));
  const step = max === 0 ? 1 : niceStep(max);
  const top = max === 0 ? 4 : (Math.floor(max / step) + 1) * step; // a marca de cima fica acima do máximo
  const ticks: number[] = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);

  const x0 = m.l;
  const x1 = w - m.r;
  const y0 = H - m.b;
  const y1 = m.t;
  const X = (i: number) => (n <= 1 ? x0 : x0 + (i * (x1 - x0)) / (n - 1));
  const Y = (v: number) => y0 - (v / top) * (y0 - y1);

  const labelCount = w < 420 ? 3 : w < 640 ? 4 : 5;
  const labelIdx = Array.from({ length: labelCount }, (_, j) => Math.round((j * (n - 1)) / (labelCount - 1)));
  const total = points.reduce((s, p) => s + p.value, 0);

  return (
    <div ref={ref} className="relative min-h-[11rem] w-full min-w-0 flex-1 overflow-hidden">
      <svg
        width={w}
        height={H}
        viewBox={`0 0 ${w} ${H}`}
        role="img"
        aria-label={`${label}: ${total === 0 ? "nenhum registro no período" : `${formatInt(total)} no período`}`}
        className="absolute inset-0 block max-w-full"
      >
        {ticks.slice(1).map((t) => (
          <line key={t} x1={x0} x2={x1} y1={Y(t)} y2={Y(t)} stroke="#2b2b2b" strokeWidth={1} />
        ))}
        <line x1={x0} x2={x1} y1={y0} y2={y0} stroke="#4a4a4a" strokeWidth={1} />
        {ticks.map((t) => (
          <text key={t} x={x0 - 8} y={Y(t) + 4} textAnchor="end" fontSize={11} fill="#949494" className="num">
            {t}
          </text>
        ))}
        <polyline
          points={points.map((p, i) => `${X(i).toFixed(1)},${Y(p.value).toFixed(1)}`).join(" ")}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {labelIdx.map((idx, j) => (
          <text
            key={idx}
            x={X(idx)}
            y={H - 6}
            fontSize={11}
            fill="#949494"
            textAnchor={j === 0 ? "start" : j === labelIdx.length - 1 ? "end" : "middle"}
            className="num"
          >
            {points[idx]?.label}
          </text>
        ))}
      </svg>
    </div>
  );
}
