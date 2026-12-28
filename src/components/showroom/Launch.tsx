"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { numToBr } from "@/lib/vehicles";

const TARGET = 100;
const title = "text-[1.125rem] font-medium leading-[1.3] lg:text-[1.375rem]";
/** Arranca forte e vai perdendo fôlego, como um carro de verdade. Chega a 100 exatamente no tempo da ficha. */
const speedAt = (t: number) => TARGET * (1 - (1 - t) ** 1.7);

/**
 * O 0 a 100 do carro em tempo real: a pessoa segura o botão e a cor do veículo enche o quadro no tempo que ele leva.
 * Sem JavaScript (ou parado), o quadro mostra o tempo da ficha técnica.
 */
export function Launch({ seconds }: { seconds: number }) {
  const label = numToBr(seconds, 1);
  const flood = useRef<HTMLDivElement>(null);
  const figures = useRef<(HTMLSpanElement | null)[]>([]);
  const units = useRef<(HTMLSpanElement | null)[]>([]);
  const button = useRef<HTMLSpanElement>(null);
  const frame = useRef(0);
  const back = useRef(0);
  const running = useRef(false);
  const [message, setMessage] = useState("");

  const paint = useCallback((figure: string, unit: string, action: string, fill: number) => {
    figures.current.forEach((el) => el && (el.textContent = figure));
    units.current.forEach((el) => el && (el.textContent = unit));
    if (button.current) button.current.textContent = action;
    if (flood.current) flood.current.style.clipPath = `inset(0 ${100 - fill}% 0 0)`;
  }, []);

  const rest = useCallback(() => paint(label, "s", "Segure para acelerar", 100), [label, paint]);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      window.clearTimeout(back.current);
    },
    [],
  );

  const start = () => {
    if (running.current) return;
    running.current = true;
    window.clearTimeout(back.current);
    setMessage("");
    const began = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.max(0, (now - began) / 1000);
      const t = Math.min(elapsed / seconds, 1);
      const speed = speedAt(t);
      paint(String(Math.round(speed)), "km/h", `${Math.min(elapsed, seconds).toFixed(1).replace(".", ",")} s`, speed);
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else {
        running.current = false;
        setMessage(`100 km/h em ${label} segundos.`);
        back.current = window.setTimeout(rest, 2200);
      }
    };
    frame.current = requestAnimationFrame(tick);
  };

  const release = () => {
    if (!running.current) return;
    running.current = false;
    cancelAnimationFrame(frame.current);
    if (button.current) button.current.textContent = "Segure até chegar a 100";
    back.current = window.setTimeout(rest, 1400);
  };

  const layer = (i: number) => (
    <div className="flex flex-col gap-10 px-6 pb-28 pt-6">
      {i === 0 ? <h3 className={title}>De 0 a 100 km/h</h3> : <p className={title}>De 0 a 100 km/h</p>}
      <p className="num showroom-figure">
        <span ref={(el) => void (figures.current[i] = el)}>{label}</span>
        <span ref={(el) => void (units.current[i] = el)} className="ml-[0.16em] text-[0.32em] tracking-[-0.02em]">
          s
        </span>
      </p>
    </div>
  );

  return (
    <div className="relative overflow-hidden bg-[var(--stage)] text-[#efefed] [container-type:inline-size]">
      {layer(0)}
      <div ref={flood} aria-hidden="true" className="absolute inset-0 bg-[var(--accent)] text-[var(--accent-ink)]">
        {layer(1)}
      </div>
      <div className="absolute inset-x-6 bottom-6">
        <button
          type="button"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            start();
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onKeyDown={(e) => {
            if (e.key !== " " && e.key !== "Enter") return;
            e.preventDefault();
            if (!e.repeat) start();
          }}
          onKeyUp={(e) => (e.key === " " || e.key === "Enter") && release()}
          onBlur={release}
          onContextMenu={(e) => e.preventDefault()}
          className="num inline-flex h-14 w-full touch-none select-none items-center justify-center rounded-full bg-black px-8 text-[1.0625rem] font-medium text-white transition-transform duration-150 [-webkit-touch-callout:none] active:scale-[.97]"
      >
          <span ref={button}>Segure para acelerar</span>
        </button>
      </div>
      <p role="status" className="sr-only">
        {message}
      </p>
    </div>
  );
}
