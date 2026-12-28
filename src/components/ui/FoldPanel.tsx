import { ChevronDown } from "lucide-react";

/** Panel que recolhe: fechado, mostra só o título e um resumo. Os campos dentro continuam sendo enviados com o formulário. */
export function FoldPanel({ title, summary, meta, open, children }: {
  title: string;
  /** Resumo de uma linha enquanto está fechado. */
  summary: string;
  /** Orientação enquanto está aberto. */
  meta: string;
  open: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={open} className="group min-w-0 rounded-2xl bg-surface">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 transition-colors duration-150 hover:bg-raised group-open:hover:bg-transparent [&::-webkit-details-marker]:hidden">
        <div className="min-w-0">
          <h2 className="text-section font-semibold text-ink">{title}</h2>
          <p className="mt-1 text-small text-muted group-open:hidden">{summary}</p>
          <p className="mt-1 hidden text-small text-faint group-open:block">{meta}</p>
        </div>
        <ChevronDown size={20} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="px-5 pb-5 pt-1">{children}</div>
    </details>
  );
}
