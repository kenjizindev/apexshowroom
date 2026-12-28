"use client";

import { useEffect, useRef, useState } from "react";
import { Nfc } from "lucide-react";

interface Reader {
  write(message: { records: { recordType: "url"; data: string }[] }, options?: { signal?: AbortSignal }): Promise<void>;
}
type ReaderClass = new () => Reader;

const readerClass = () => (window as unknown as { NDEFReader?: ReaderClass }).NDEFReader;

const ERRORS: Record<string, string> = {
  NotAllowedError: "O celular não liberou o NFC. Permita o acesso quando o navegador pedir e tente de novo.",
  NotSupportedError: "O NFC está desligado ou este chip não é compatível. Confira o NFC nas configurações do celular.",
  NotReadableError: "O NFC está desligado. Ligue nas configurações do celular e tente de novo.",
  NetworkError: "O chip se afastou antes de terminar, ou está travado. Encoste de novo e segure por um instante.",
};

/** Grava o endereço no chip direto do navegador. Só o Chrome no Android oferece isso; nos demais, explica o caminho. */
export function NfcWriter({ url, provisional }: { url: string; provisional: boolean }) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [state, setState] = useState<"idle" | "waiting" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    setSupported(Boolean(readerClass()));
    return () => abort.current?.abort();
  }, []);

  async function write() {
    const Ctor = readerClass();
    if (!Ctor) return;
    if (provisional && !window.confirm("Este endereço é provisório. Se o domínio mudar, será preciso regravar o chip. Gravar mesmo assim?")) return;
    const controller = new AbortController();
    abort.current = controller;
    setError(null);
    setState("waiting");
    try {
      await new Ctor().write({ records: [{ recordType: "url", data: url }] }, { signal: controller.signal });
      setState("done");
    } catch (e) {
      setState("idle");
      if (controller.signal.aborted) return;
      setError(ERRORS[e instanceof Error ? e.name : ""] ?? "Não foi possível gravar o chip. Tente de novo.");
    }
  }

  if (supported === null) return null;
  if (!supported) {
    return <p className="text-muted">Abra esta página no Chrome de um celular Android para gravar o chip direto por aqui, sem aplicativo. No iPhone, siga os passos abaixo.</p>;
  }
  return (
    <div>
      <button
        type="button"
        onClick={() => (state === "waiting" ? abort.current?.abort() : void write())}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 font-medium text-primary-ink transition-colors duration-150 hover:bg-white/85 sm:w-auto"
      >
        <Nfc size={18} strokeWidth={1.5} aria-hidden="true" />
        {state === "waiting" ? "Cancelar gravação" : state === "done" ? "Gravar outro chip" : "Gravar chip com este celular"}
      </button>
      <p role="status" className={`mt-3 ${state === "done" ? "text-positive" : "text-muted"}`}>
        {state === "waiting" ? "Encoste a etiqueta na parte de trás do celular e segure." : state === "done" ? "Chip gravado. Encoste de novo para testar." : ""}
      </p>
      {error ? (
        <p role="alert" className="mt-1 text-negative">
          {error}
        </p>
      ) : null}
    </div>
  );
}
