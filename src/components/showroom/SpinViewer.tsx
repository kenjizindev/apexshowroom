"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Rotate3d } from "lucide-react";

/** Ordem de carga: ângulos espalhados primeiro, para o carro já girar enquanto o resto chega. */
function loadOrder(count: number) {
  const order: number[] = [];
  for (const step of [8, 4, 2, 1]) for (let i = 0; i < count; i += step) if (!order.includes(i)) order.push(i);
  return order;
}

/** Giro com fotos reais. Recebe os endereços na ordem da volta (ao redor do carro, sempre para a direita). */
export function SpinViewer({ frames, title, className = "" }: { frames: string[]; title: string; className?: string }) {
  const count = frames.length;
  const canvas = useRef<HTMLCanvasElement>(null);
  const images = useRef<(HTMLImageElement | null)[]>([]);
  const position = useRef(0);
  const intro = useRef(0);
  const drag = useRef<{ x: number; from: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const [failed, setFailed] = useState(0);
  const [touched, setTouched] = useState(false);
  const key = frames.join("|");

  /** Desenha o ângulo pedido ou, se ele ainda não chegou, o mais próximo já carregado. */
  const show = useCallback(
    (target: number) => {
      const i = ((Math.round(target) % count) + count) % count;
      position.current = i;
      setIndex(i);
      for (let d = 0; d <= count / 2; d++) {
        const img = images.current[(i + d) % count] ?? images.current[(i - d + count) % count];
        const el = canvas.current;
        if (!img || !el) continue;
        if (el.width !== img.naturalWidth || el.height !== img.naturalHeight) {
          el.width = img.naturalWidth;
          el.height = img.naturalHeight;
        }
        el.getContext("2d")?.drawImage(img, 0, 0);
        return;
      }
    },
    [count],
  );

  useEffect(() => {
    let active = true;
    images.current = new Array(count).fill(null);
    position.current = 0;
    setLoaded(0);
    setFailed(0);
    const queue = loadOrder(count);
    const next = () => {
      const i = queue.shift();
      if (i === undefined || !active) return;
      const img = new Image();
      img.decoding = "async";
      const done = (ok: boolean) => {
        if (!active) return;
        if (ok) {
          images.current[i] = img;
          setLoaded((n) => n + 1);
          show(position.current);
        } else setFailed((n) => n + 1);
        next();
      };
      img.onload = () => done(true);
      img.onerror = () => done(false);
      img.src = frames[i];
    };
    for (let k = 0; k < 4; k++) next();
    return () => {
      active = false;
      window.clearInterval(intro.current);
    };
    // `key` resume a lista de quadros: o efeito só recomeça quando as fotos mudam de verdade.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, count, show]);

  const finished = loaded + failed === count;
  const stopIntro = () => {
    window.clearInterval(intro.current);
    setTouched(true);
  };

  // Uma volta completa ao terminar de carregar: mostra que o carro gira.
  useEffect(() => {
    if (!finished || touched || loaded < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let step = 0;
    const timer = window.setInterval(() => {
      step += 1;
      show(step);
      if (step >= count) window.clearInterval(timer);
    }, 2600 / count);
    intro.current = timer;
    return () => window.clearInterval(timer);
  }, [finished, touched, loaded, count, show]);

  if (count < 2) return null;
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={`Girar ${title}`}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={index + 1}
      aria-valuetext={`Ângulo ${index + 1} de ${count}`}
      onKeyDown={(e) => {
        const dir = e.key === "ArrowRight" ? -1 : e.key === "ArrowLeft" ? 1 : 0;
        if (!dir) return;
        e.preventDefault();
        stopIntro();
        show(position.current + dir);
      }}
      onPointerDown={(e) => {
        stopIntro();
        drag.current = { x: e.clientX, from: position.current };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        // Atravessar a tela com o dedo dá uma volta inteira.
        show(drag.current.from - ((e.clientX - drag.current.x) / e.currentTarget.clientWidth) * count);
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      className={`relative touch-pan-y cursor-grab select-none overflow-hidden active:cursor-grabbing ${className}`}
    >
      <canvas ref={canvas} aria-hidden="true" className="size-full object-contain" />
      {finished && loaded === 0 ? (
        <p role="alert" className="absolute inset-0 grid place-items-center px-6 text-center text-[#e6e6e3]">Não foi possível carregar as fotos do giro. Recarregue a página.</p>
      ) : !finished ? (
        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-white/15" role="progressbar" aria-label="Carregando o giro" aria-valuemin={0} aria-valuemax={count} aria-valuenow={loaded}>
          <div className="h-full bg-[var(--accent)] transition-[width] duration-200" style={{ width: `${(loaded / count) * 100}%` }} />
        </div>
      ) : null}
      <p
        className={`pointer-events-none absolute bottom-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-black/70 px-4 py-2 text-[0.875rem] text-white transition-opacity duration-500 ${loaded > 1 && !touched ? "opacity-100" : "opacity-0"}`}
      >
        <Rotate3d size={16} strokeWidth={1.5} aria-hidden="true" />
        Arraste para girar
      </p>
    </div>
  );
}
