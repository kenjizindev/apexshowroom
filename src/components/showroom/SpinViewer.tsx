"use client";

import { useRef, useState } from "react";
import { SUPABASE_URL } from "@/lib/env";

export function SpinViewer({ frames, title }: { frames: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  const start = useRef<{ x: number; index: number } | null>(null);
  if (frames.length < 2) return null;
  const src = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/vehicle-360/${path}`;
  return <section aria-label={`Visualização 360 graus de ${title}`} className="mx-auto max-w-[96rem] px-6 lg:px-12">
    <div className="relative aspect-[4/3] max-h-[72svh] overflow-hidden rounded-2xl bg-[#0c0c0c] touch-pan-y"
      onPointerDown={e => { start.current = { x: e.clientX, index }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={e => { if (!start.current) return; const dx = e.clientX - start.current.x; const step = Math.round(dx / Math.max(24, e.currentTarget.clientWidth / frames.length)); setIndex((start.current.index - step + frames.length) % frames.length); }}
      onPointerUp={() => { start.current = null; }} onPointerCancel={() => { start.current = null; }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}<img src={src(frames[index])} alt={`${title}, ângulo ${index + 1} de ${frames.length}`} draggable={false} className="size-full select-none object-contain" />
      <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/65 px-3 py-1 text-xs text-white">Arraste para girar · 360°</span>
    </div>
  </section>;
}
