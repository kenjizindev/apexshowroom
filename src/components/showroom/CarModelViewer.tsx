"use client";

import { createElement, useEffect, useRef, useState } from "react";
import { Rotate3d } from "lucide-react";
import { SUPABASE_URL } from "@/lib/env";
import { spinUrl } from "@/lib/spin";
import { SpinViewer } from "./SpinViewer";

type View = "spin" | "exterior" | "interior";
const VIEW_LABEL: Record<View, string> = { spin: "Giro 360°", exterior: "Modelo 3D", interior: "Interior" };
type Phase = "loading" | "ready" | "error";

const modelUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/vehicle-models/${path}`;

/** O visualizador faz parte do sistema (não vem de outro site) e só é baixado quando existe um modelo 3D. */
async function loadViewer() {
  const { ModelViewerElement } = await import("@google/model-viewer");
  // Nítido no computador; no celular a resolução pode cair um pouco para o giro não travar.
  ModelViewerElement.minimumRenderScale = window.matchMedia("(pointer: coarse)").matches ? 0.6 : 0.85;
}

function ModelStage({ path, title, close }: { path: string; title: string; close: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const [defined, setDefined] = useState(false);
  const [phase, setPhase] = useState<Phase>("loading");
  const [percent, setPercent] = useState(0);
  const [touched, setTouched] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [still, setStill] = useState(false);
  // Tela deitada: sobra largura, então o carro pode ocupar bem mais do palco.
  const [wide, setWide] = useState(false);
  // Monitor comum: desenha com o dobro da resolução e reduz, para as bordas não ficarem serrilhadas.
  const [sharp, setSharp] = useState(false);

  useEffect(() => {
    let active = true;
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setSharp(window.devicePixelRatio < 1.5 && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
    const landscape = window.matchMedia("(min-aspect-ratio: 5/4)");
    const onTurn = () => setWide(landscape.matches);
    onTurn();
    landscape.addEventListener("change", onTurn);
    loadViewer().then(
      () => active && setDefined(true),
      () => active && setPhase("error"),
    );
    return () => {
      active = false;
      landscape.removeEventListener("change", onTurn);
    };
  }, [attempt]);

  // Fluidez vem antes da nitidez: se o computador não acompanhar, volta à resolução normal.
  useEffect(() => {
    if (!sharp || phase !== "ready") return;
    let frame = 0;
    let last = 0;
    const times: number[] = [];
    const tick = (now: number) => {
      // Intervalos longos são aba em segundo plano, não lentidão.
      if (last && now - last < 500) times.push(now - last);
      last = now;
      if (times.length < 90) frame = requestAnimationFrame(tick);
      else if (times.slice(30).sort((a, b) => a - b)[30] > 24) setSharp(false);
    };
    // Espera o giro automático começar, quando o carro é desenhado sem parar.
    const timer = window.setTimeout(() => (frame = requestAnimationFrame(tick)), 1500);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [sharp, phase]);

  useEffect(() => {
    const el = ref.current;
    if (!defined || !el) return;
    const onProgress = (e: Event) => setPercent(Math.round((e as CustomEvent<{ totalProgress: number }>).detail.totalProgress * 100));
    const onLoad = () => setPhase("ready");
    const onError = () => setPhase("error");
    const onCamera = (e: Event) => {
      if ((e as CustomEvent<{ source: string }>).detail.source === "user-interaction") setTouched(true);
    };
    el.addEventListener("progress", onProgress);
    el.addEventListener("load", onLoad);
    el.addEventListener("error", onError);
    el.addEventListener("camera-change", onCamera);
    // O endereço entra só depois dos avisos ligados: um modelo já em cache não carrega sem ser notado.
    el.setAttribute("src", modelUrl(path));
    return () => {
      el.removeEventListener("progress", onProgress);
      el.removeEventListener("load", onLoad);
      el.removeEventListener("error", onError);
      el.removeEventListener("camera-change", onCamera);
    };
  }, [defined, path, attempt]);

  const retry = () => {
    setPhase("loading");
    setPercent(0);
    setAttempt((n) => n + 1);
  };

  return (
    <div className="stage relative h-[clamp(15rem,58svh,44rem)] lg:h-[clamp(24rem,66svh,52rem)] w-full overflow-hidden">
      {defined
        ? createElement("model-viewer", {
            key: attempt,
            ref,
            alt: title,
            "camera-controls": "",
            ...(still ? {} : { "auto-rotate": "" }),
            // Só gira: sem zoom, sem arrastar com dois dedos e sem recentralizar ao tocar.
            "disable-zoom": "",
            "disable-pan": "",
            "disable-tap": "",
            "rotation-per-second": "8deg",
            "auto-rotate-delay": "1000",
            // O dobro do tamanho pede o dobro da resposta ao arrastar.
            "orbit-sensitivity": sharp ? "2" : "1",
            "interpolation-decay": "80",
            "touch-action": "pan-y",
            "shadow-intensity": "0.8",
            exposure: "1.2",
            "tone-mapping": "aces",
            "environment-image": "neutral",
            "interaction-prompt": "none",
            "camera-orbit": close && wide ? "25deg 76deg 68%" : "25deg 74deg 95%",
            "field-of-view": close && wide ? "24deg" : "30deg",
            loading: "eager",
            className: `transition-opacity duration-700 ${phase === "ready" ? "opacity-100" : "opacity-0"}`,
            style: {
              ...(sharp ? { width: "200%", height: "200%" } : { width: "100%", height: "100%" }),
              // De perto, a perspectiva joga o carro para baixo: sobe um pouco para centralizar e livrar o aviso.
              transform: `translateY(${close && wide ? (sharp ? -3.5 : -7) : 0}%) scale(${sharp ? 0.5 : 1})`,
              transformOrigin: "0 0",
              background: "transparent", "--poster-color": "transparent", "--progress-bar-color": "transparent",
            },
          })
        : null}

      {/* Enquanto o 3D baixa: só o progresso, sem foto do carro. */}
      <div
        aria-hidden={phase === "ready"}
        className={`absolute inset-0 transition-opacity duration-700 ${phase === "ready" ? "pointer-events-none opacity-0" : "opacity-100"}`}
      >
        <div className="absolute inset-x-6 top-1/2 mx-auto -translate-y-1/2 max-w-[20rem] text-center text-[0.875rem] text-[#e6e6e3]">
          {phase === "error" ? (
            <div role="alert">
              <p>Não foi possível abrir o modelo 3D.</p>
              <button type="button" onClick={retry} className="mt-3 h-11 rounded-full border border-white/30 bg-black/50 px-5 font-medium transition-colors duration-150 hover:bg-white/10">
                Tentar de novo
              </button>
            </div>
          ) : (
            <>
              <p className="num">Preparando o carro em 3D{percent > 0 ? `, ${percent}%` : ""}</p>
              <div className="mt-3 h-0.5 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-label="Carregando modelo 3D" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
                <div className="h-full bg-[var(--accent)] transition-[width] duration-300" style={{ width: `${percent}%` }} />
              </div>
            </>
          )}
        </div>
      </div>

      <p
        className={`pointer-events-none absolute bottom-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-black/60 px-4 py-2 text-[0.875rem] text-white transition-opacity duration-500 ${phase === "ready" && !touched ? "opacity-100" : "opacity-0"}`}
      >
        <Rotate3d size={16} strokeWidth={1.5} aria-hidden="true" />
        Arraste para girar
      </p>
    </div>
  );
}

/** Uma vista por vez: o giro com fotos reais vem primeiro (mais leve e fiel); o 3D só é baixado se for a vista aberta. */
export function CarModelViewer({
  title,
  frames,
  models,
}: {
  title: string;
  frames: string[];
  models: { exterior: string | null; interior: string | null };
}) {
  const views = (["spin", "exterior", "interior"] as const).filter((k) => (k === "spin" ? frames.length > 1 : models[k]));
  const [view, setView] = useState<View>(views[0] ?? "exterior");
  const path = view === "spin" ? null : models[view];
  if (views.length === 0) return null;

  return (
    <section aria-label={`${title}, veja por todos os lados`} className="mx-auto max-w-[110rem] lg:px-12">
      {path ? (
        <ModelStage key={path} path={path} title={`${title}, ${view === "exterior" ? "vista externa" : "vista interna"}`} close={view === "exterior"} />
      ) : (
        <SpinViewer frames={frames.map(spinUrl)} title={title} className="mx-auto aspect-[4/3] max-h-[72svh] w-full bg-black lg:max-h-[60svh] lg:rounded-2xl" />
      )}
      {views.length > 1 ? (
        <div className="mt-4 flex justify-center">
          <div role="group" aria-label="Vista do carro" className="inline-flex rounded-full bg-[#161616] p-1">
            {views.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={view === k}
                onClick={() => setView(k)}
                className={`h-11 rounded-full px-4 text-[0.9375rem] transition-colors duration-150 ${view === k ? "bg-[#2a2a2a] text-white" : "text-[#9d9d9a] hover:text-white"}`}
              >
                {VIEW_LABEL[k]}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
