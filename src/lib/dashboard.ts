import { PLANS, type Plan, type PlanId } from "@/config/plans";
import type { OrgRow } from "@/lib/auth/context";
import type { createClient } from "@/lib/supabase/server";
import { formatDayMonth, formatTime } from "@/lib/format";

export type Period = 7 | 30 | 90;
export const PERIODS: Period[] = [7, 30, 90];

export interface DayPoint {
  /** Dia em ISO (AAAA-MM-DD), no fuso da loja. */
  date: string;
  views: number;
  contacts: number;
}

export interface TopVehicle {
  slug: string;
  title: string;
  views: number;
}

export interface ActivityItem {
  id: string;
  kind: "view" | "whatsapp" | "lead";
  text: string;
  at: string;
}

export interface SetupStep {
  id: string;
  label: string;
  done: boolean;
  /** Para onde o passo leva quando ainda está pendente. */
  href?: string;
}

export interface DashboardData {
  period: Period;
  generatedAt: string;
  plan: Plan;
  vehicles: { total: number; available: number; reserved: number; sold: number };
  views: number;
  contacts: number;
  /** Aberturas por origem: toque na etiqueta NFC, leitura do QR Code ou link direto. */
  origins: { nfc: number; qr: number; direct: number };
  whatsappClicks: number;
  series: DayPoint[];
  topVehicles: TopVehicle[];
  recent: ActivityItem[];
  setup: SetupStep[];
}

/** Dias do período, do mais antigo ao de hoje, no fuso da loja. */
export function lastDays(period: Period, now = new Date()): string[] {
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }); // AAAA-MM-DD
  const days: string[] = [];
  for (let i = period - 1; i >= 0; i--) {
    days.push(fmt.format(new Date(now.getTime() - i * 86_400_000)));
  }
  return days;
}

interface Summary {
  vehicles: { total: number; available: number; reserved: number; sold: number; published: number };
  tags: { total: number; linked: number };
  store_configured: boolean;
  views: number;
  whatsapp_clicks: number;
  contacts: number;
  origins: { nfc: number; qr: number; direct: number };
  series: { date: string; views: number; contacts: number }[];
  top_vehicles: { slug: string; title: string; views: number }[];
  recent: { kind: "view" | "whatsapp" | "lead"; at: string; title: string | null }[];
}

const RECENT_LABEL = { view: "Página aberta", whatsapp: "Clique no WhatsApp", lead: "Pedido de contato" } as const;

/**
 * Números reais do dashboard: a função SQL `dashboard_summary` roda com as permissões de quem está
 * logado (RLS), então uma loja nunca enxerga dados de outra. Loja nova devolve zeros e listas vazias.
 */
export async function getDashboardData(
  period: Period,
  supabase: Awaited<ReturnType<typeof createClient>>,
  org: OrgRow,
): Promise<DashboardData> {
  const { data, error } = await supabase.rpc("dashboard_summary", { p_org: org.id, p_days: period });
  if (error || !data) throw new Error("dashboard_summary falhou");
  const d = data as Summary;
  const now = new Date();
  const known = PLANS[org.plan as PlanId];

  return {
    period,
    generatedAt: now.toISOString(),
    plan: { id: (known?.id ?? "teste") as PlanId, label: known?.label ?? "Plano", vehicleLimit: org.vehicle_limit, userLimit: org.user_limit },
    vehicles: { total: d.vehicles.total, available: d.vehicles.available, reserved: d.vehicles.reserved, sold: d.vehicles.sold },
    views: d.views,
    contacts: d.contacts,
    origins: d.origins,
    whatsappClicks: d.whatsapp_clicks,
    series: d.series,
    topVehicles: d.top_vehicles.map((v) => ({ slug: v.slug, title: v.title, views: v.views })),
    recent: d.recent.map((r, i) => {
      const at = new Date(r.at);
      return {
        id: `${r.kind}-${i}`,
        kind: r.kind === "whatsapp" ? "whatsapp" : r.kind,
        text: r.title ? `${RECENT_LABEL[r.kind]}: ${r.title}` : RECENT_LABEL[r.kind],
        at: `${formatDayMonth(at)} ${formatTime(at)}`,
      };
    }),
    setup: [
      { id: "store", label: "Configurar a loja", done: d.store_configured, href: "/painel/configuracoes" },
      { id: "vehicle", label: "Cadastrar o primeiro veículo", done: d.vehicles.total > 0, href: "/painel/veiculos/novo" },
      { id: "publish", label: "Adicionar fotos e publicar", done: d.vehicles.published > 0, href: "/painel/veiculos" },
      { id: "tag", label: "Gerar a etiqueta ou o QR Code", done: d.tags.total > 0, href: "/painel/etiquetas" },
      { id: "link", label: "Vincular a etiqueta ao carro", done: d.tags.linked > 0, href: "/painel/etiquetas" },
    ],
  };
}
