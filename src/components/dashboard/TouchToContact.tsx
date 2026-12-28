import { Panel } from "@/components/ui/Panel";
import { formatInt } from "@/lib/format";

interface Props {
  views: number;
  whatsappClicks: number;
  contacts: number;
  origins: { nfc: number; qr: number; direct: number };
  period: number;
}

/**
 * Elemento próprio do produto: o caminho do cliente, da página aberta ao contato.
 * As barras têm a proporção real em relação às aberturas; sem aberturas, ficam vazias.
 */
export function TouchToContact({ views, whatsappClicks, contacts, origins, period }: Props) {
  console.assert(views === origins.nfc + origins.qr + origins.direct, "origens devem somar as visualizações");
  const rows = [
    { label: "Páginas abertas", value: views },
    { label: "Cliques no WhatsApp", value: whatsappClicks },
    { label: "Pedidos de contato", value: contacts },
  ];
  // Com menos aberturas que pedidos (aberturas bloqueadas ou da própria equipe), a taxa não faz sentido.
  const rate = views > 0 && contacts <= views ? `${((contacts / views) * 100).toFixed(1).replace(".", ",")}%` : null;

  return (
    <Panel title="Do toque ao contato" meta={`${period} dias`}>
      <ul>
        {rows.map((r) => (
          <li key={r.label} className="py-3 first:pt-0">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-muted">{r.label}</span>
              <span className="num text-ink">{formatInt(r.value)}</span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-raised">
              <div className="h-full rounded-full bg-accent" style={{ width: `${(r.value / Math.max(views, whatsappClicks, contacts, 1)) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-small text-faint">
        Pedidos de contato por página aberta:{" "}
        {rate ? <span className="num text-ink">{rate}</span> : <span>{views > 0 ? "poucos dados no período" : "sem aberturas no período"}</span>}
      </p>
      <p className="mt-4 text-small text-faint">Como as páginas foram abertas</p>
      <dl className="mt-2 grid grid-cols-3 gap-3 rounded-xl bg-raised/60 p-3">
        {[
          ["NFC", origins.nfc],
          ["QR Code", origins.qr],
          ["Link direto", origins.direct],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-small text-faint">{label}</dt>
            <dd className="num mt-0.5 text-section text-ink">{formatInt(value as number)}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}
