"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { removeLogoAction } from "../actions";
import { compressImage } from "@/lib/image-compress";
import { mediaUrl } from "@/lib/vehicles";

export function LogoUploader({ logoPath }: { logoPath: string | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const blob = await compressImage(file, 600, 0.9);
      const body = new FormData();
      body.append("file", blob, "logo.webp");
      const res = await fetch("/api/organization/logo", { method: "POST", body });
      if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "Falha no envio.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha no envio.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-raised">
        {logoPath ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mediaUrl(logoPath)} alt="Logotipo da loja" className="size-full object-contain" />
        ) : (
          <span className="px-2 text-center text-small text-faint">Sem logotipo</span>
        )}
      </div>
      <div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Escolher o logotipo"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
            e.target.value = "";
          }}
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className="h-9 max-lg:h-11 rounded-full border border-control px-4 text-[0.8125rem] font-medium text-ink transition-colors duration-150 hover:bg-raised disabled:opacity-50"
          >
            {busy ? "Enviando…" : logoPath ? "Trocar logotipo" : "Enviar logotipo"}
          </button>
          {logoPath ? (
            <form action={removeLogoAction}>
              <button type="submit" className="h-9 max-lg:h-11 rounded-full px-3 text-[0.8125rem] text-muted transition-colors duration-150 hover:bg-raised hover:text-white">
                Remover
              </button>
            </form>
          ) : null}
        </div>
        <p className="mt-2 text-small text-faint">PNG com fundo transparente funciona melhor. Aparece nas páginas públicas.</p>
        {error ? <p role="alert" className="mt-2 text-[0.875rem] text-negative">{error}</p> : null}
      </div>
    </div>
  );
}
