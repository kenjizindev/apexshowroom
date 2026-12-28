"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, Star, Trash2 } from "lucide-react";
import { deleteImageAction, reorderImagesAction, setCoverAction } from "@/app/painel/veiculos/actions";
import { compressImage } from "@/lib/image-compress";
import { MAX_IMAGES, mediaUrl, type ImageRow } from "@/lib/vehicles";

interface UploadItem {
  name: string;
  state: "wait" | "work" | "done" | "error";
  message?: string;
}

const iconButton =
  "grid size-9 place-items-center max-lg:min-[360px]:size-11 rounded-full text-muted transition-colors duration-150 hover:bg-raised hover:text-white disabled:opacity-40 disabled:hover:bg-transparent";

export function PhotoManager({ vehicleId, images }: { vehicleId: string; images: ImageRow[] }) {
  const router = useRouter();
  const [items, setItems] = useState<ImageRow[]>(images);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setItems(images), [images]);
  const remaining = MAX_IMAGES - items.length;

  async function handleFiles(list: FileList | File[]) {
    setMessage(null);
    let files = Array.from(list);
    if (files.length === 0) return;
    if (files.length > remaining) {
      setMessage(`Cabem mais ${remaining} foto(s) neste veículo (máximo de ${MAX_IMAGES}). Enviando só as primeiras.`);
      files = files.slice(0, Math.max(remaining, 0));
    }
    if (files.length === 0) return;

    setUploading(true);
    const state: UploadItem[] = files.map((f) => ({ name: f.name, state: "wait" }));
    setUploads([...state]);
    for (let i = 0; i < files.length; i++) {
      state[i] = { ...state[i], state: "work" };
      setUploads([...state]);
      try {
        const blob = await compressImage(files[i]);
        const body = new FormData();
        body.append("file", blob, blob.type === "image/webp" ? "foto.webp" : "foto.jpg");
        const res = await fetch(`/api/vehicles/${vehicleId}/images`, { method: "POST", body });
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(data?.error ?? "Falha no envio.");
        }
        state[i] = { ...state[i], state: "done" };
      } catch (err) {
        state[i] = { ...state[i], state: "error", message: err instanceof Error ? err.message : "Falha no envio." };
      }
      setUploads([...state]);
    }
    setUploading(false);
    router.refresh();
    if (state.every((s) => s.state === "done")) setTimeout(() => setUploads([]), 1500);
  }

  function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    setItems(next);
    setMessage(null);
    startTransition(async () => {
      const res = await reorderImagesAction(vehicleId, next.map((i) => i.id));
      if (!res.ok) {
        setItems(items);
        setMessage(res.message ?? "Não foi possível reordenar.");
      }
      router.refresh();
    });
  }

  function makeCover(id: string) {
    setMessage(null);
    startTransition(async () => {
      const res = await setCoverAction(id);
      if (!res.ok) setMessage(res.message ?? "Não foi possível trocar a capa.");
      router.refresh();
    });
  }

  function remove(id: string) {
    if (!window.confirm("Excluir esta foto?")) return;
    setMessage(null);
    startTransition(async () => {
      const res = await deleteImageAction(id);
      if (!res.ok) setMessage(res.message ?? "Não foi possível excluir.");
      router.refresh();
    });
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center transition-colors duration-150 ${
          dragging ? "border-white bg-raised/60" : "border-[#2e2e2e]"
        }`}
      >
        <ImagePlus size={22} strokeWidth={1.5} className="text-muted" aria-hidden="true" />
        <p className="text-ink"><span className="lg:hidden">Escolha as fotos ou tire na hora</span><span className="max-lg:hidden">Arraste as fotos aqui ou escolha no computador</span></p>
        <p className="text-small text-faint">
          JPG, PNG ou WebP. As fotos são reduzidas antes do envio. {items.length} de {MAX_IMAGES} fotos.
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          aria-label="Escolher fotos"
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          disabled={uploading || remaining <= 0}
          onClick={() => inputRef.current?.click()}
          className="mt-1 inline-flex h-9 max-lg:h-11 items-center rounded-full bg-primary px-4 text-[0.8125rem] font-medium text-primary-ink transition-colors duration-150 hover:bg-white/85 disabled:opacity-50"
        >
          {uploading ? "Enviando…" : "Escolher fotos"}
        </button>
      </div>

      {message ? (
        <p role="alert" className="mt-3 rounded-xl bg-raised/60 px-4 py-3 text-[0.875rem] text-negative">
          {message}
        </p>
      ) : null}

      {uploads.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-1" aria-live="polite">
          {uploads.map((u, i) => (
            <li key={`${u.name}-${i}`} className="flex items-baseline justify-between gap-3 text-[0.875rem]">
              <span className="truncate text-muted">{u.name}</span>
              <span className={u.state === "error" ? "text-negative" : u.state === "done" ? "text-ink" : "text-faint"}>
                {u.state === "wait" ? "Na fila" : u.state === "work" ? "Enviando…" : u.state === "done" ? "Enviada" : u.message}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {items.length > 0 ? (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {items.map((img, i) => (
            <li key={img.id} className="min-w-0">
              <div className="relative overflow-hidden rounded-xl bg-raised">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(img.storage_path)} alt={`Foto ${i + 1} do veículo`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                {img.is_cover ? (
                  <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2.5 py-1 text-small text-white">Capa</span>
                ) : (
                  <button type="button" className="absolute bottom-1.5 right-1.5 grid size-11 place-items-center rounded-full bg-black/70 text-white transition-colors duration-150 hover:bg-black disabled:opacity-40 lg:size-9" aria-label="Usar como capa" title="Usar como capa" disabled={pending} onClick={() => makeCover(img.id)}>
                    <Star size={16} strokeWidth={1.5} />
                  </button>
                )}
              </div>
              <div className="mt-1 flex items-center justify-between">
                <div className="flex">
                  <button type="button" className={iconButton} aria-label="Mover para antes" disabled={pending || i === 0} onClick={() => move(i, -1)}>
                    <ChevronLeft size={18} strokeWidth={1.5} />
                  </button>
                  <button type="button" className={iconButton} aria-label="Mover para depois" disabled={pending || i === items.length - 1} onClick={() => move(i, 1)}>
                    <ChevronRight size={18} strokeWidth={1.5} />
                  </button>
                </div>
                <div className="flex items-center">
                  <button type="button" className={iconButton} aria-label="Excluir foto" disabled={pending} onClick={() => remove(img.id)}>
                    <Trash2 size={16} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
