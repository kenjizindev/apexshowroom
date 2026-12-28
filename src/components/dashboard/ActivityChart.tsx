"use client";

import { useState } from "react";
import { Panel } from "@/components/ui/Panel";
import { formatInt } from "@/lib/format";
import { TimeSeries } from "./TimeSeries";

export interface DayRow {
  label: string;
  views: number;
  contacts: number;
}

const METRICS = [
  { id: "views", tab: "Visualizações", title: "Visualizações por dia", empty: "Nenhuma visualização" },
  { id: "contacts", tab: "Contatos", title: "Contatos por dia", empty: "Nenhum contato" },
] as const;

export function ActivityChart({ rows, period }: { rows: DayRow[]; period: number }) {
  const [metric, setMetric] = useState<(typeof METRICS)[number]["id"]>("views");
  const current = METRICS.find((m) => m.id === metric)!;
  const points = rows.map((r) => ({ label: r.label, value: r[metric] }));
  const total = points.reduce((s, p) => s + p.value, 0);

  return (
    <Panel title="Atividade" meta={`Últimos ${period} dias`}>
      <div role="tablist" aria-label="Medida do gráfico" className="mb-4 inline-flex self-start rounded-full bg-ground p-0.5">
        {METRICS.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={metric === m.id}
            onClick={() => setMetric(m.id)}
            className={`h-7 max-lg:h-11 rounded-full px-3 text-[0.8125rem] font-medium transition-colors duration-150 ${
              metric === m.id ? "bg-raised text-white" : "text-muted hover:text-white"
            }`}
          >
            {m.tab}
          </button>
        ))}
      </div>
      <p className="num mb-3 text-[2rem] font-semibold leading-none text-ink">
        {formatInt(total)}
        <span className="ml-2 text-[0.875rem] font-normal text-muted">{metric === "views" ? (total === 1 ? "página aberta" : "páginas abertas") : total === 1 ? "pedido de contato" : "pedidos de contato"}</span>
      </p>
      {total === 0 ? (
        <p className="mb-2 text-muted">
          {current.empty} nos últimos {period} dias. As aberturas das etiquetas aparecem aqui.
        </p>
      ) : null}
      <TimeSeries points={points} label={current.title} />
    </Panel>
  );
}
