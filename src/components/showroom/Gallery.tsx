"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { mediaUrl } from "@/lib/vehicles";

interface Props {
  images: { path: string; cover: boolean }[];
  title: string;
}

const arrow =
  "grid size-12 place-items-center rounded-full bg-black/60 text-white transition-colors duration-150 hover:bg-black/85 focus-visible:outline-white";

export function Gallery({ images, title }: Props) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const touchX = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const count = images.length;

  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  // Teclado: setas trocam a foto, Esc fecha o modo tela cheia.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
      else if (e.key === "Escape") setOpen(false);
    };
    if (!open) return;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, index, go]);

  if (count === 0) {
    return (
      <div className="mx-auto grid aspect-[16/9] max-w-[96rem] place-items-center rounded-2xl bg-[#0c0c0c] text-[#9d9d9a]">Este veículo ainda não tem fotos.</div>
    );
  }

  // Só desenha a foto atual e as vizinhas (a próxima já fica carregada, a troca é instantânea e suave).
  const visible = [index, (index + 1) % count, (index - 1 + count) % count].filter((v, i, a) => a.indexOf(v) === i);
  const swipe = {
    onTouchStart: (e: React.TouchEvent) => (touchX.current = e.touches[0].clientX),
    onTouchEnd: (e: React.TouchEvent) => {
      if (touchX.current === null) return;
      const dx = e.changedTouches[0].clientX - touchX.current;
      if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
      touchX.current = null;
    },
  };

  return (
    <section aria-label={`Fotos de ${title}`} className="mx-auto max-w-[110rem] px-4 sm:px-6 lg:px-12">
      <div
        {...swipe}
        className="relative aspect-[4/3] max-h-[72svh] w-full overflow-hidden rounded-2xl bg-[#0c0c0c] sm:aspect-[16/10]"
      >
        <div className="parallax absolute inset-0">
          {visible.map((i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={images[i].path}
              src={mediaUrl(images[i].path)}
              alt={i === index ? `${title}, foto ${i + 1} de ${count}` : ""}
              aria-hidden={i === index ? undefined : true}
              loading={i === 0 ? "eager" : "lazy"}
              decoding="async"
              className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ease-out ${i === index ? "opacity-100" : "opacity-0"}`}
            />
          ))}
        </div>
        <button type="button" onClick={() => setOpen(true)} aria-label="Ver em tela cheia" className="absolute inset-0 cursor-zoom-in focus-visible:outline-offset-[-4px]" />
        {count > 1 ? (
          <>
            <div className="pointer-events-none absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between">
              <button type="button" onClick={() => go(index - 1)} aria-label="Foto anterior" className={`${arrow} pointer-events-auto`}>
                <ChevronLeft size={22} strokeWidth={1.5} />
              </button>
              <button type="button" onClick={() => go(index + 1)} aria-label="Próxima foto" className={`${arrow} pointer-events-auto`}>
                <ChevronRight size={22} strokeWidth={1.5} />
              </button>
            </div>
            <p className="num pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-[0.875rem] text-white" aria-live="polite">
              {index + 1} / {count}
            </p>
          </>
        ) : null}
      </div>

      {count > 1 ? (
        <ul className="mt-3 hidden flex-wrap gap-2 sm:flex" aria-label="Miniaturas">
          {images.map((img, i) => (
            <li key={img.path}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-label={`Ver foto ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className={`block h-14 w-20 overflow-hidden rounded-lg bg-[#0c0c0c] transition-opacity duration-200 ${i === index ? "opacity-100 outline outline-2 outline-offset-2 outline-white" : "opacity-55 hover:opacity-90"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(img.path)} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {open ? (
        <div role="dialog" aria-modal="true" aria-label={`Fotos de ${title}`} className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95" {...swipe}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mediaUrl(images[index].path)} alt={`${title}, foto ${index + 1} de ${count}`} className="max-h-full max-w-full object-contain" />
          <button ref={closeRef} type="button" onClick={() => setOpen(false)} aria-label="Fechar" className={`${arrow} absolute right-4 top-4`}>
            <X size={22} strokeWidth={1.5} />
          </button>
          {count > 1 ? (
            <>
              <button type="button" onClick={() => go(index - 1)} aria-label="Foto anterior" className={`${arrow} absolute left-4 top-1/2 -translate-y-1/2`}>
                <ChevronLeft size={22} strokeWidth={1.5} />
              </button>
              <button type="button" onClick={() => go(index + 1)} aria-label="Próxima foto" className={`${arrow} absolute right-4 top-1/2 -translate-y-1/2`}>
                <ChevronRight size={22} strokeWidth={1.5} />
              </button>
              <p className="num absolute bottom-4 left-1/2 -translate-x-1/2 text-[0.875rem] text-white">
                {index + 1} / {count}
              </p>
            </>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
