"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPublicClient } from "@/lib/supabase/public";

type Kind = "exterior" | "interior";
type Notice = { tone: "error" | "ok"; text: string };

const MAX_BYTES = 30 * 1024 * 1024;
/** Acima disso o cliente espera demais no 4G; o envio continua liberado, só avisamos. */
const HEAVY_BYTES = 10 * 1024 * 1024;
const LABEL: Record<Kind, string> = { exterior: "Exterior", interior: "Interior" };
const mb = (bytes: number) => `${(bytes / 1024 / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;

const outlineButton =
  "inline-flex h-9 max-lg:h-11 items-center rounded-full border border-control px-4 text-[0.8125rem] font-medium transition-colors duration-150 hover:bg-raised disabled:opacity-50";

export function Model3DManager({ vehicleId, models }: { vehicleId: string; models: Record<Kind, string | null> }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const inputs = useRef<Record<Kind, HTMLInputElement | null>>({ exterior: null, interior: null });
  const fail = (text: string) => setNotice({ tone: "error", text });

  // Sair no meio do envio perde o arquivo: o navegador pede confirmação.
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  async function upload(kind: Kind, file?: File) {
    if (!file) return;
    setNotice(null);
    if (file.size > MAX_BYTES) return fail(`O arquivo tem ${mb(file.size)} e passa do limite de 30 MB.`);
    if (file.size < 20) return fail("O arquivo parece incompleto. Selecione um GLB válido.");
    const header = new DataView(await file.slice(0, 12).arrayBuffer());
    if (header.getUint32(0, true) !== 0x46546c67 || header.getUint32(4, true) !== 2 || header.getUint32(8, true) !== file.size) {
      return fail("O arquivo não parece ser um GLB v2 válido.");
    }

    const endpoint = `/api/vehicles/${vehicleId}/models`;
    const send = (method: "POST" | "PUT", body: object) =>
      fetch(endpoint, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(`Enviando ${LABEL[kind].toLowerCase()} (${mb(file.size)}). Não feche esta página.`);
    try {
      const grantResponse = await send("POST", { kind, size: file.size });
      const grant = await grantResponse.json().catch(() => ({}));
      if (!grantResponse.ok) return fail(grant.error ?? `Não foi possível iniciar o envio (HTTP ${grantResponse.status}).`);

      const { error } = await createPublicClient().storage.from("vehicle-models").uploadToSignedUrl(grant.path, grant.token, file, { contentType: "model/gltf-binary" });
      if (error) return fail(`O modelo não foi recebido: ${error.message}`);

      setBusy("Conferindo o arquivo…");
      const finishResponse = await send("PUT", { kind, path: grant.path });
      const finish = await finishResponse.json().catch(() => ({}));
      if (!finishResponse.ok) return fail(finish.error ?? `O modelo chegou, mas não foi registrado (HTTP ${finishResponse.status}).`);

      setNotice({
        tone: "ok",
        text:
          file.size > HEAVY_BYTES
            ? `Modelo enviado. Ele tem ${mb(file.size)} e pode demorar para abrir no 4G do cliente: uma versão com menos de 10 MB abre mais rápido.`
            : "Modelo enviado. Confira na pré-visualização.",
      });
      router.refresh();
    } catch {
      fail("Não consegui concluir o envio. Confira a conexão e tente novamente.");
    } finally {
      setBusy(null);
    }
  }

  async function remove(kind: Kind) {
    if (!window.confirm(`Remover o modelo 3D (${LABEL[kind].toLowerCase()})? O arquivo é apagado e não tem volta.`)) return;
    setNotice(null);
    setBusy("Removendo…");
    try {
      const res = await fetch(`/api/vehicles/${vehicleId}/models?kind=${kind}`, { method: "DELETE" });
      if (!res.ok) fail("Não foi possível remover o modelo.");
      router.refresh();
    } catch {
      fail("Não foi possível remover o modelo. Confira a conexão.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <p className="text-muted">Arquivos .glb de até 30 MB. Prefira menos de 10 MB, para abrir rápido no celular. Se houver giro 360°, o cliente vê o giro primeiro e escolhe o 3D se quiser.</p>
      <ul className="mt-2">
        {(["exterior", "interior"] as const).map((kind) => (
          <li key={kind} className="flex flex-wrap items-center justify-between gap-3 border-b border-rule py-3 last:border-0">
            <div>
              <p className="text-ink">{LABEL[kind]}</p>
              <p className="mt-0.5 flex items-center gap-2 text-small text-faint">
                <span aria-hidden="true" className={`size-2 rounded-full ${models[kind] ? "bg-positive" : "border border-control"}`} />
                {models[kind] ? "Modelo no ar" : "Sem modelo"}
              </p>
            </div>
            <div className="flex gap-2">
              <input
                ref={(el) => {
                  inputs.current[kind] = el;
                }}
                type="file"
                accept=".glb,model/gltf-binary"
                className="hidden"
                aria-label={`Escolher modelo 3D, ${LABEL[kind].toLowerCase()}`}
                onChange={(e) => {
                  void upload(kind, e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <button type="button" disabled={busy !== null} onClick={() => inputs.current[kind]?.click()} className={`${outlineButton} text-ink`}>
                {models[kind] ? "Trocar arquivo" : "Enviar arquivo"}
              </button>
              {models[kind] ? (
                <button type="button" disabled={busy !== null} onClick={() => void remove(kind)} className={`${outlineButton} text-muted`}>
                  Remover
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      {busy ? (
        <div role="status" className="mt-3">
          <p className="text-ink">{busy}</p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-raised">
            <div className="busy-bar h-full w-1/3 rounded-full bg-accent" />
          </div>
        </div>
      ) : null}
      {notice ? (
        <p role={notice.tone === "error" ? "alert" : "status"} className={`mt-3 ${notice.tone === "error" ? "text-negative" : "text-ink"}`}>
          {notice.text}
        </p>
      ) : null}
    </div>
  );
}
