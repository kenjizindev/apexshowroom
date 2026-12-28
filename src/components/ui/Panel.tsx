interface Props {
  /** Âncora para links internos da página. */
  id?: string;
  title: string;
  /** Texto cinza à direita do título (período, total). */
  meta?: React.ReactNode;
  /** Título fora do cartão, como na lateral direita do painel. */
  outside?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function Panel({ id, title, meta, outside = false, className = "", children }: Props) {
  const heading = (
    <div className={`flex items-baseline justify-between gap-3 ${outside ? "mb-2" : "mb-4"}`}>
      <h2 className="text-section font-semibold text-ink">{title}</h2>
      {meta ? <span className="text-small text-faint">{meta}</span> : null}
    </div>
  );
  if (outside) {
    return (
      <section id={id} className={`min-w-0 scroll-mt-20 ${className}`}>
        {heading}
        <div className="rounded-2xl bg-surface p-5">{children}</div>
      </section>
    );
  }
  return (
    <section id={id} className={`flex min-w-0 scroll-mt-20 flex-col rounded-2xl bg-surface p-5 ${className}`}>
      {heading}
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  );
}

/** Seção vazia mantém o quadro e ganha uma frase. Tracejado só existe aqui e nos gráficos. */
export function EmptyLine({ children }: { children: React.ReactNode }) {
  return (
    <p className="grid min-h-[2.375rem] place-items-center rounded-lg border border-dashed border-[#2e2e2e] px-3 py-2 text-center text-small text-faint">
      {children}
    </p>
  );
}
