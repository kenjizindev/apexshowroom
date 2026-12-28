"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Layers, TriangleAlert, X } from "lucide-react";
import { SpinViewer } from "@/components/showroom/SpinViewer";
import { ISSUE_TEXT, measureShot, shotIssue, spinSide, type ShotIssue, type ShotStats } from "@/lib/spin";

interface Shot {
  blob: Blob;
  url: string;
  stats: ShotStats;
  issue: ShotIssue | null;
  /** Caminho no Storage, preenchido quando a foto sobe. Numa nova tentativa, só sobe o que falta. */
  path?: string;
}
type Step = "intro" | "shoot" | "review";

const OUT_W = 1280;
const OUT_H = 960;
const TIPS = [
  ["Espaço em volta", "Deixe uns 3 metros livres de cada lado do carro."],
  ["Luz suave", "Sombra ou dia nublado. Sol forte cria reflexos na pintura."],
  ["Mesma distância e altura", "Celular deitado, na altura do peito, sem usar zoom."],
  ["Sempre para a direita", "Olhando para o carro, comece na frente e ande para a sua direita."],
];

const primary =
  "inline-flex h-12 items-center justify-center rounded-full bg-primary px-6 font-medium text-primary-ink transition-colors duration-150 hover:bg-white/85 disabled:opacity-50";
const outline =
  "inline-flex h-12 items-center justify-center rounded-full border border-control px-6 font-medium text-ink transition-colors duration-150 hover:bg-raised disabled:opacity-50";

/** Carro visto de cima com um ponto por foto: mostra onde ficar agora. */
function Ring({ total, current, done, className = "" }: { total: number; current: number; done: boolean[]; className?: string }) {
  const at = (i: number) => {
    const a = (i / total) * Math.PI * 2;
    return { x: 60 - Math.sin(a) * 50, y: 60 - Math.cos(a) * 50 };
  };
  const me = at(current);
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={`Posição ${current + 1} de ${total}: ${spinSide(current, total)}`} className={className}>
      <rect x="45" y="29" width="30" height="62" rx="11" fill="#2a2a2a" stroke="#8a8a8a" strokeWidth="1.5" />
      <path d="M49 47q11-6 22 0l-2 8H51zM51 76h18l2 6q-11 4-22 0z" fill="#0c0c0c" />
      <path d="M50 32h5M65 32h5" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      <path d={`M60 60 L${me.x} ${me.y}`} stroke="var(--accent)" strokeWidth="1" strokeDasharray="2 3" />
      {done.map((ok, i) => {
        const p = at(i);
        const active = i === current;
        return <circle key={i} cx={p.x} cy={p.y} r={active ? 5.5 : 2.6} fill={active ? "#fff" : ok ? "var(--accent)" : "#555"} />;
      })}
    </svg>
  );
}

const toBlob = (canvas: HTMLCanvasElement, type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.8));

export function SpinCapture({ vehicleId, title, initial, onClose }: { vehicleId: string; title: string; initial: Blob[] | null; onClose: (saved: boolean) => void }) {
  const [step, setStep] = useState<Step>(initial ? "review" : "intro");
  const [total, setTotal] = useState(initial?.length ?? 24);
  const [shots, setShots] = useState<(Shot | null)[]>([]);
  const [current, setCurrent] = useState(0);
  const [retaking, setRetaking] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [ghost, setGhost] = useState(true);
  const [taking, setTaking] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const urls = useRef<string[]>([]);
  const dialog = useRef<HTMLDivElement>(null);
  const alive = useRef(true);

  const makeUrl = useCallback((blob: Blob) => {
    const url = URL.createObjectURL(blob);
    urls.current.push(url);
    return url;
  }, []);

  useEffect(() => {
    alive.current = true;
    document.body.style.overflow = "hidden";
    dialog.current?.focus();
    return () => {
      alive.current = false;
      document.body.style.overflow = "";
      urls.current.forEach((u) => URL.revokeObjectURL(u));
      urls.current = [];
    };
  }, []);

  // Fotos prontas entram direto na conferência, com a mesma checagem de luz e nitidez.
  useEffect(() => {
    if (!initial) return;
    let active = true;
    void (async () => {
      const measured: { blob: Blob; stats: ShotStats }[] = [];
      for (const blob of initial) {
        const bitmap = await createImageBitmap(blob);
        measured.push({ blob, stats: measureShot(bitmap) });
        bitmap.close();
      }
      if (!active) return;
      setShots(measured.map((m, i) => ({ ...m, url: makeUrl(m.blob), issue: shotIssue(m.stats, measured.filter((_, j) => j !== i).map((x) => x.stats)) })));
    })().catch(() => active && setError("Não foi possível ler as fotos escolhidas."));
    return () => {
      active = false;
    };
  }, [initial, makeUrl]);

  // A câmera desliga sozinha ao sair da tela de fotografar.
  useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream]);
  useEffect(() => {
    if (step !== "shoot" || !stream || !video.current) return;
    video.current.srcObject = stream;
    void video.current.play().catch(() => undefined);
    let lock: { release(): Promise<void> } | undefined;
    navigator.wakeLock?.request("screen").then((l) => (lock = l), () => undefined);
    return () => void lock?.release().catch(() => undefined);
  }, [step, stream]);

  const taken = shots.filter(Boolean).length;
  const unsaved = taken > 0;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const leave = useCallback(() => {
    if (progress !== null) return;
    if (unsaved && !window.confirm("Sair sem salvar? As fotos desta volta serão perdidas.")) return;
    onClose(false);
  }, [progress, unsaved, onClose]);

  async function openCamera(at: number) {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Este navegador não abre a câmera aqui. Use o Chrome ou o Safari no celular, com o endereço seguro (https).");
      return;
    }
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1440 } },
        audio: false,
      });
      if (!alive.current) return media.getTracks().forEach((t) => t.stop());
      setCurrent(at);
      setStream(media);
      setStep("shoot");
    } catch (e) {
      setError(
        e instanceof Error && e.name === "NotAllowedError"
          ? "A câmera está bloqueada. Permita o acesso nas configurações do navegador e tente de novo."
          : "Não foi possível abrir a câmera. Feche outros aplicativos que a estejam usando e tente de novo.",
      );
    }
  }

  function start(count: number) {
    setTotal(count);
    setShots(new Array(count).fill(null));
    setRetaking(false);
    void openCamera(0);
  }

  function finishShooting() {
    setStream(null);
    setRetaking(false);
    setStep("review");
  }

  async function shoot() {
    const v = video.current;
    if (!v?.videoWidth || taking) return;
    setTaking(true);
    setError(null);
    try {
      // Recorta em 4:3 pelo centro: a foto sai igual ao que aparece na tela, com o celular em pé ou deitado.
      const w = Math.min(v.videoWidth, (v.videoHeight * 4) / 3);
      const h = (w * 3) / 4;
      const canvas = document.createElement("canvas");
      canvas.width = OUT_W;
      canvas.height = OUT_H;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error();
      ctx.drawImage(v, (v.videoWidth - w) / 2, (v.videoHeight - h) / 2, w, h, 0, 0, OUT_W, OUT_H);
      let blob = await toBlob(canvas, "image/webp");
      if (blob?.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg");
      if (!blob) throw new Error();
      const stats = measureShot(canvas);
      const others = shots.filter((s, i): s is Shot => s !== null && i !== current).map((s) => s.stats);
      const shot: Shot = { blob, stats, issue: shotIssue(stats, others), url: makeUrl(blob) };
      const next = shots.map((s, i) => (i === current ? shot : s));
      setShots(next);
      navigator.vibrate?.(30);
      const missing = next.findIndex((s) => s === null);
      if (retaking || missing === -1) finishShooting();
      else setCurrent(missing);
    } catch {
      setError("Não consegui guardar a foto. Tente de novo.");
    } finally {
      setTaking(false);
    }
  }

  async function save() {
    if (shots.some((s) => s === null)) return;
    const list = shots as Shot[];
    setError(null);
    setProgress(0);
    const base = `/api/vehicles/${vehicleId}/360`;
    const read = async (res: Response) => {
      const data = (await res.json().catch(() => ({}))) as { path?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Falha no envio.");
      return data;
    };
    try {
      let sent = list.filter((s) => s.path).length;
      setProgress(sent);
      const queue = list.filter((s) => !s.path);
      const worker = async () => {
        for (let shot = queue.shift(); shot; shot = queue.shift()) {
          const body = new FormData();
          body.append("file", shot.blob, shot.blob.type === "image/webp" ? "giro.webp" : "giro.jpg");
          shot.path = (await read(await fetch(base, { method: "POST", body }))).path;
          sent += 1;
          setProgress(sent);
        }
      };
      const results = await Promise.allSettled([worker(), worker(), worker()]);
      const failed = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
      if (failed) throw failed.reason;
      await read(await fetch(base, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paths: list.map((s) => s.path) }) }));
      onClose(true);
    } catch (e) {
      const text = e instanceof TypeError || !(e instanceof Error) ? "A conexão caiu durante o envio." : e.message;
      setError(`${text} As fotos continuam aqui: toque em salvar para tentar de novo.`);
      setProgress(null);
    }
  }

  const complete = shots.length > 0 && shots.every(Boolean);
  const reviewFrames = useMemo(() => shots.filter((s): s is Shot => s !== null).map((s) => s.url), [shots]);
  const previous = retaking ? (shots[current] ?? shots[(current - 1 + total) % total]) : shots[current - 1];
  const issues = shots.filter((s) => s?.issue).length;

  return createPortal(
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label="Captura guiada do giro 360°"
      tabIndex={-1}
      onKeyDown={(e) => e.key === "Escape" && leave()}
      className="fixed inset-0 z-[80] flex flex-col bg-ground text-ink outline-none"
    >
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line pl-4 pr-2">
        <p className="num truncate font-medium">
          {step === "intro" ? "Giro 360°" : step === "shoot" ? `Foto ${current + 1} de ${total}` : `Conferir o giro, ${shots.length} fotos`}
        </p>
        <button type="button" onClick={leave} disabled={progress !== null} aria-label="Fechar captura" className="grid size-11 place-items-center rounded-full hover:bg-raised disabled:opacity-40">
          <X size={20} strokeWidth={1.5} />
        </button>
      </header>

      {error ? (
        <p role="alert" className="shrink-0 bg-surface px-4 py-3 text-negative">
          {error}
        </p>
      ) : null}

      {step === "intro" ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-[34rem] flex-col gap-7 px-4 py-6">
            <div className="flex items-center gap-5">
              <Ring total={24} current={2} done={Array.from({ length: 24 }, (_, i) => i < 2)} className="size-32 shrink-0" />
              <h2 className="text-title font-semibold">Uma volta no carro, uma foto a cada passo</h2>
            </div>
            <dl className="flex flex-col gap-4">
              {TIPS.map(([name, text]) => (
                <div key={name}>
                  <dt className="font-medium">{name}</dt>
                  <dd className="mt-0.5 text-muted">{text}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-col gap-3">
              <button type="button" onClick={() => start(24)} className={primary}>
                Começar com 24 fotos
              </button>
              <button type="button" onClick={() => start(12)} className={outline}>
                Versão rápida, 12 fotos
              </button>
              <p className="text-center text-small text-faint">Com 24 fotos o giro fica mais suave.</p>
            </div>
          </div>
        </div>
      ) : null}

      {step === "shoot" ? (
        <div className="flex min-h-0 flex-1 flex-col landscape:flex-row">
          <div className="grid min-h-0 flex-1 place-items-center bg-black">
            <div className="relative aspect-[4/3] w-full overflow-hidden landscape:h-full landscape:w-auto landscape:max-w-full">
              <video ref={video} autoPlay playsInline muted className="absolute inset-0 size-full object-cover" />
              {ghost && previous ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previous.url} alt="" className="absolute inset-0 size-full object-cover opacity-30" />
              ) : null}
              {/* Moldura: o carro inteiro cabe dentro dela e as rodas ficam na linha de baixo. */}
              <svg viewBox="0 0 400 300" aria-hidden="true" className="absolute inset-0 size-full" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
                <path d="M28 88V64h24M348 64h24v24M372 212v24h-24M52 236H28v-24" />
                <path d="M60 236h280" strokeDasharray="4 7" strokeOpacity=".7" />
              </svg>
              {!retaking && current > 0 && shots[current - 1]?.issue ? (
                <p role="status" className="absolute inset-x-3 top-3 mx-auto flex w-fit items-center gap-2 rounded-full bg-black/80 px-4 py-2 text-[#e3b04b]">
                  <TriangleAlert size={16} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
                  {ISSUE_TEXT[shots[current - 1]!.issue!]}
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-center justify-center gap-4 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 landscape:w-56 landscape:gap-3 landscape:px-3 landscape:py-2">
            <div className="flex w-full max-w-[26rem] items-center gap-4 landscape:flex-col landscape:gap-1 landscape:text-center">
              <Ring total={total} current={current} done={shots.map(Boolean)} className="size-24 shrink-0 landscape:size-20" />
              <div className="min-w-0" aria-live="polite">
                <p className="text-section font-semibold">{spinSide(current, total)}</p>
                <p className="mt-1 text-muted landscape:sr-only">
                  {retaking ? "Volte a esta posição e tire de novo." : current === 0 ? "Fique de frente. Carro inteiro na moldura, rodas na linha." : `${total > 16 ? "Um passo" : "Dois passos"} para a direita. Alinhe com a foto anterior, em transparência.`}
                </p>
              </div>
            </div>
            <div className="grid w-full max-w-[26rem] grid-cols-3 items-center landscape:grid-cols-2 landscape:gap-y-1">
              <button
                type="button"
                disabled={retaking || current === 0 || taking}
                onClick={() => {
                  const last = current - 1;
                  setShots((s) => s.map((x, i) => (i === last ? null : x)));
                  setCurrent(last);
                }}
                className="h-11 justify-self-start rounded-full px-3 text-[0.8125rem] text-muted hover:text-white disabled:opacity-30 landscape:order-2 landscape:justify-self-center landscape:px-1"
              >
                Refazer última
              </button>
              <button
                type="button"
                onClick={() => void shoot()}
                disabled={taking}
                aria-label={`Tirar foto ${current + 1} de ${total}`}
                className="grid size-[4.5rem] place-items-center justify-self-center rounded-full border-4 border-white transition-transform duration-100 active:scale-95 disabled:opacity-50 landscape:col-span-2"
              >
                <span className="size-14 rounded-full bg-white" />
              </button>
              <button
                type="button"
                aria-pressed={ghost}
                aria-label="Mostrar a foto anterior em transparência"
                onClick={() => setGhost((g) => !g)}
                className={`inline-flex h-11 items-center gap-2 justify-self-end rounded-full px-3 text-[0.8125rem] landscape:order-3 landscape:justify-self-center landscape:px-1 ${ghost ? "text-white" : "text-muted"}`}
              >
                <Layers size={18} strokeWidth={1.5} aria-hidden="true" />
                Guia
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {step === "review" ? (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto max-w-[44rem] px-4 py-5">
              {reviewFrames.length > 1 ? (
                <SpinViewer frames={reviewFrames} title={title} className="aspect-[4/3] w-full rounded-xl bg-black" />
              ) : (
                <p role="status" className="py-10 text-center text-muted">Preparando as fotos…</p>
              )}
              <p className="mt-4 text-muted">
                {issues > 0 ? `${issues} ${issues === 1 ? "foto pode ser melhorada" : "fotos podem ser melhoradas"}, veja as marcadas. ` : "Gire para conferir se o carro não pula de tamanho ou de altura. "}
                {initial ? "Se a ordem estiver errada, feche e renomeie os arquivos em sequência." : "Toque numa foto para tirar de novo."}
              </p>
              <ul className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
                {shots.map((s, i) =>
                  s ? (
                    <li key={s.url}>
                      <button
                        type="button"
                        disabled={initial !== null || progress !== null}
                        onClick={() => {
                          setRetaking(true);
                          void openCamera(i);
                        }}
                        aria-label={`Foto ${i + 1}${s.issue ? `: ${ISSUE_TEXT[s.issue]}` : ""}${initial ? "" : " Tirar de novo"}`}
                        className={`relative block w-full overflow-hidden rounded-lg ${s.issue ? "outline outline-2 outline-[#e3b04b]" : ""}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={s.url} alt="" className="aspect-[4/3] w-full object-cover" />
                        <span className="num absolute bottom-1 left-1 rounded-full bg-black/75 px-2 text-small">{i + 1}</span>
                      </button>
                      {s.issue ? <p className="mt-1 text-small text-[#e3b04b]">{ISSUE_TEXT[s.issue].split(".")[0]}</p> : null}
                    </li>
                  ) : null,
                )}
              </ul>
            </div>
          </div>
          <footer className="shrink-0 border-t border-line px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
            <div className="mx-auto flex max-w-[44rem] flex-col gap-3">
              {progress !== null ? (
                <div className="h-1 overflow-hidden rounded-full bg-raised" role="progressbar" aria-label="Enviando fotos" aria-valuemin={0} aria-valuemax={shots.length} aria-valuenow={progress}>
                  <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${(progress / Math.max(shots.length, 1)) * 100}%` }} />
                </div>
              ) : null}
              <button type="button" onClick={() => void save()} disabled={!complete || progress !== null} className={primary}>
                {progress !== null ? `Enviando ${progress} de ${shots.length}…` : "Salvar giro 360°"}
              </button>
            </div>
          </footer>
        </>
      ) : null}
    </div>,
    document.body,
  );
}
