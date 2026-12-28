import type { Metadata } from "next";
import Link from "next/link";
import { deleteLeadAction } from "./actions";
import { SegmentedLinks } from "@/components/dashboard/SegmentedLinks";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { requireStoreContext } from "@/lib/auth/context";
import { formatDayMonth, formatPhoneBr, formatTime } from "@/lib/format";
import { buildWhatsAppUrl } from "@/lib/showroom";
import { vehicleTitle } from "@/lib/vehicles";

export const metadata: Metadata = { title: "Contatos" };

interface Lead {
  id: string;
  vehicle_id: string | null;
  request_type: "info" | "visit" | "test_drive";
  name: string;
  phone: string;
  preferred_date: string | null;
  preferred_period: "morning" | "afternoon" | null;
  origin: "nfc" | "qr" | "direct";
  created_at: string;
}

const TYPE_LABEL = { info: "Informações", visit: "Visita", test_drive: "Test drive" } as const;
const ORIGIN_LABEL = { nfc: "Etiqueta NFC", qr: "QR Code", direct: "Link direto" } as const;
const FILTERS = [
  { id: "todos", label: "Todos" },
  { id: "info", label: "Informações" },
  { id: "visit", label: "Visitas" },
  { id: "test_drive", label: "Test drives" },
] as const;

export default async function ContatosPage({ searchParams }: { searchParams: Promise<{ t?: string; ok?: string; erro?: string }> }) {
  const sp = await searchParams;
  const filter = ["info", "visit", "test_drive"].includes(sp.t ?? "") ? (sp.t as Lead["request_type"]) : "todos";
  const { supabase, membership } = await requireStoreContext();
  const isAdmin = membership.role === "admin";

  let query = supabase
    .from("leads")
    .select("id, vehicle_id, request_type, name, phone, preferred_date, preferred_period, origin, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (filter !== "todos") query = query.eq("request_type", filter);
  const { data } = await query;
  const leads = (data ?? []) as Lead[];

  const ids = [...new Set(leads.map((l) => l.vehicle_id).filter((x): x is string => Boolean(x)))];
  const titles = new Map<string, string>();
  if (ids.length) {
    const { data: vs } = await supabase.from("vehicles").select("id, brand, model, version, model_year").in("id", ids);
    for (const v of (vs ?? []) as { id: string; brand: string; model: string; version: string | null; model_year: number }[]) {
      titles.set(v.id, `${vehicleTitle(v)} ${v.model_year}`);
    }
  }

  return (
    <div className="max-w-[88rem]">
      <h1 className="font-brand text-title font-semibold" style={{ fontStretch: "108%" }}>
        Contatos
      </h1>
      <p className="mt-1 mb-5 text-muted">Pedidos de informação, visita e test drive feitos nas páginas dos seus veículos. Responda pelo WhatsApp em um clique.</p>

      {sp.ok ? <p role="status" className="mb-4 rounded-xl bg-surface px-4 py-3 text-[0.875rem] text-ink">Contato excluído.</p> : null}
      {sp.erro ? <p role="alert" className="mb-4 rounded-xl bg-surface px-4 py-3 text-[0.875rem] text-negative">{sp.erro}</p> : null}

      <div className="mb-4">
        <SegmentedLinks label="Filtrar por tipo" options={FILTERS.map((f) => ({ label: f.label, href: f.id === "todos" ? "/painel/contatos" : `/painel/contatos?t=${f.id}`, active: f.id === filter }))} />
      </div>

      {leads.length === 0 ? (
        <div className="rounded-2xl bg-surface px-6 py-12 text-center">
          <p className="text-section font-semibold text-ink">{filter === "todos" ? "Nenhum contato recebido ainda" : "Nenhum contato deste tipo"}</p>
          <p className="mx-auto mt-1 max-w-[30rem] text-muted">Quando um cliente pedir informações ou agendar uma visita na página de um veículo publicado, o pedido aparece aqui.</p>
        </div>
      ) : (
        <div className="rounded-2xl bg-surface px-5 py-2">
          <div className="hidden grid-cols-[minmax(0,1.2fr)_minmax(0,1.3fr)_minmax(0,1fr)_9rem_auto] gap-x-4 py-3 text-small text-faint lg:grid">
            <span>Cliente</span>
            <span>Veículo</span>
            <span>Pedido</span>
            <span>Origem e hora</span>
            <span className="w-[11.5rem]" />
          </div>
          <ul>
            {leads.map((l, i) => {
              const title = l.vehicle_id ? titles.get(l.vehicle_id) : null;
              const first = l.name.split(" ")[0];
              const wa = buildWhatsAppUrl(l.phone, `Olá, ${first}! Aqui é da ${membership.org.name}. Recebemos o seu pedido${title ? ` sobre o ${title}` : ""}. Como posso ajudar?`);
              const when = new Date(l.created_at);
              return (
                <li key={l.id} className={`grid grid-cols-1 items-center gap-x-4 gap-y-1 py-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.3fr)_minmax(0,1fr)_9rem_auto] ${i > 0 ? "border-t border-rule" : ""}`}>
                  <div className="min-w-0">
                    <p className="truncate text-ink">{l.name}</p>
                    <p className="num text-small text-faint">{formatPhoneBr(l.phone)}</p>
                  </div>
                  <p className="min-w-0 text-muted max-sm:line-clamp-2 sm:truncate">
                    {l.vehicle_id && title ? (
                      <Link href={`/painel/veiculos/${l.vehicle_id}`} className="underline-offset-4 hover:underline">
                        {title}
                      </Link>
                    ) : (
                      <span className="text-faint">Veículo excluído</span>
                    )}
                  </p>
                  <p className="min-w-0 text-ink">
                    {TYPE_LABEL[l.request_type]}
                    {l.preferred_date ? (
                      <span className="num block text-small text-muted">
                        {formatDayMonth(new Date(`${l.preferred_date}T12:00:00-03:00`))}, {l.preferred_period === "morning" ? "manhã" : "tarde"}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-small text-faint">
                    {ORIGIN_LABEL[l.origin]}
                    <span className="num block">
                      {formatDayMonth(when)} {formatTime(when)}
                    </span>
                  </p>
                  <div className="flex items-center gap-2 lg:w-[11.5rem] lg:justify-end">
                    <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 max-lg:h-11 items-center rounded-full bg-primary px-3.5 text-[0.8125rem] font-medium text-primary-ink transition-colors duration-150 hover:bg-white/85">
                      Responder
                    </a>
                    {isAdmin ? (
                      <ConfirmForm action={deleteLeadAction.bind(null, l.id)} message={`Excluir o contato de ${l.name}? Isso apaga o registro de vez.`}>
                        <button type="submit" className="h-8 max-lg:h-11 rounded-full px-3 text-[0.8125rem] text-muted transition-colors duration-150 hover:bg-raised hover:text-white">
                          Excluir
                        </button>
                      </ConfirmForm>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
