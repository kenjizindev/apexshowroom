import { formatInt } from "@/lib/format";

export interface Kpi {
  label: string;
  value: number;
  /** Nomeia a base e a janela da medida. Nunca um número solto. */
  caption: string;
}

/**
 * Um cartão dividido por filetes de 1px em células iguais (sem ícones, sem sparklines).
 * Aritmética: cada cell tem a mesma largura da grade e o fundo do container é o filete,
 * então a soma das células mais os filetes fecha na largura do cartão.
 */
export function KpiStrip({ items }: { items: Kpi[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-rule lg:grid-cols-5">
      {items.map((k, i) => (
        <div
          key={k.label}
          className={`bg-surface px-4 py-4 ${i === items.length - 1 && items.length % 2 === 1 ? "col-span-2 lg:col-span-1" : ""}`}
        >
          <dt className="text-muted">{k.label}</dt>
          <dd className="num mt-1 text-kpi font-semibold text-ink">{formatInt(k.value)}</dd>
          <dd className="mt-0.5 text-small text-faint">{k.caption}</dd>
        </div>
      ))}
    </dl>
  );
}
