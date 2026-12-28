"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { SpinViewer } from "@/components/showroom/SpinViewer";
import { compressImage } from "@/lib/image-compress";
import { SPIN_MAX, SPIN_MIN, spinUrl } from "@/lib/spin";
import { SpinCapture } from "./SpinCapture";

const outlineButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-control px-5 text-[0.875rem] font-medium text-ink transition-colors duration-150 hover:bg-raised disabled:opacity-50";
const primaryButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-[0.875rem] font-medium text-primary-ink transition-colors duration-150 hover:bg-white/85 disabled:opacity-50";

export function SpinPhotoManager({ vehicleId, title, frames, oldFrames }: { vehicleId: string; title: string; frames: string[]; oldFrames: number }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Blob[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [phone, setPhone] = useState(true);
  useEffect(() => setPhone(window.matchMedia("(pointer: coarse)").matches), []);

  async function pick(list: FileList | null) {
    // Câmeras numeram os arquivos: a ordem do nome é a ordem da volta.
    const files = Array.from(list ?? []).sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { numeric: true }));
    if (files.length === 0) return;
    setMessage(null);
    if (files.length < SPIN_MIN || files.length > SPIN_MAX) {
      setMessage({ error: true, text: `Escolha de ${SPIN_MIN} a ${SPIN_MAX} fotos da mesma volta. Você escolheu ${files.length}.` });
      return;
    }
    try {
      const blobs: Blob[] = [];
      for (const [i, file] of files.entries()) {
        setBusy(`Preparando foto ${i + 1} de ${files.length}…`);
        blobs.push(await compressImage(file, 1280, 0.8));
      }
      setPicked(blobs);
      setOpen(true);
    } catch (e) {
      setMessage({ error: true, text: e instanceof Error ? e.message : "Não foi possível preparar as fotos." });
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!window.confirm("Remover o giro 360°? As fotos dele são apagadas e não tem volta.")) return;
    setMessage(null);
    setBusy("Removendo…");
    try {
      const res = await fetch(`/api/vehicles/${vehicleId}/360`, { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setMessage(res.ok ? { error: false, text: "Giro removido." } : { error: true, text: data.error ?? "Não foi possível remover o giro." });
      router.refresh();
    } catch {
      setMessage({ error: true, text: "Não foi possível remover o giro. Confira a conexão." });
    } finally {
      setBusy(null);
    }
  }

  const close = (saved: boolean) => {
    setOpen(false);
    setPicked(null);
    if (saved) {
      setMessage({ error: false, text: "Giro salvo. Ele já aparece na página do carro, no lugar das fotos e do 3D." });
      router.refresh();
    }
  };

  return (
    <div>
      {frames.length > 0 ? (
        <SpinViewer frames={frames.map(spinUrl)} title={title} className="mb-4 aspect-[4/3] max-h-[26rem] w-full rounded-xl bg-black" />
      ) : (
        <p className="mb-4 max-w-[60ch] text-muted">
          Dê uma volta no carro com o celular e o cliente gira o carro de verdade na tela. O app mostra onde ficar em cada foto. Leva só algumas fotos e não custa nada.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy !== null} onClick={() => setOpen(true)} className={primaryButton}>
          <Camera size={18} strokeWidth={1.5} aria-hidden="true" />
          {frames.length > 0 ? "Fotografar de novo" : "Começar captura guiada"}
        </button>
        <button type="button" disabled={busy !== null} onClick={() => input.current?.click()} className={outlineButton}>
          Usar fotos prontas
        </button>
        {frames.length > 0 || oldFrames > 0 ? (
          <button type="button" disabled={busy !== null} onClick={() => void remove()} className={`${outlineButton} text-muted`}>
            {frames.length > 0 ? "Remover giro" : "Apagar fotos antigas"}
          </button>
        ) : null}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        aria-label="Escolher fotos do giro"
        onChange={(e) => {
          void pick(e.target.files);
          e.target.value = "";
        }}
      />
      {!phone ? <p className="mt-3 text-small text-faint">Para fotografar, abra esta mesma página no celular.</p> : null}
      {oldFrames > 0 ? (
        <p className="mt-3 text-small text-faint">
          Há {oldFrames} fotos 360° antigas guardadas aqui. Elas não aparecem para o cliente e saem quando você salvar um giro novo.
        </p>
      ) : null}
      {busy ? <p role="status" className="mt-3 text-muted">{busy}</p> : null}
      {message ? (
        <p role={message.error ? "alert" : "status"} className={`mt-3 ${message.error ? "text-negative" : "text-ink"}`}>
          {message.text}
        </p>
      ) : null}
      {open ? <SpinCapture vehicleId={vehicleId} title={title} initial={picked} onClose={close} /> : null}
    </div>
  );
}
