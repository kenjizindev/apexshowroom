"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Copiar link" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          window.prompt("Copie o endereço:", text);
        }
      }}
      className="h-8 max-lg:h-11 shrink-0 rounded-full border border-control px-3.5 text-[0.8125rem] font-medium text-ink transition-colors duration-150 hover:bg-raised"
    >
      {copied ? "Copiado" : label}
    </button>
  );
}
