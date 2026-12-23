import type { Metadata } from "next";
import { ActivityChart } from "@/components/dashboard/ActivityChart";
import { KpiStrip } from "@/components/dashboard/KpiStrip";
import { SegmentedLinks } from "@/components/dashboard/SegmentedLinks";
import { SetupPanel } from "@/components/dashboard/SetupPanel";
import { TouchToContact } from "@/components/dashboard/TouchToContact";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyLine, Panel } from "@/components/ui/Panel";
import { PERIODS, getDashboardData, type Period } from "@/lib/dashboard";
import { requireStoreContext } from "@/lib/auth/context";
import { formatDayMonth, formatTime } from "@/lib/format";

export const metadata: Metadata = { title: "Painel" };

const parsePeriod = (raw?: string): Period => {
  const n = Number(raw);
  return (PERIODS as number[]).includes(n) ? (n as Period) : 30;
};

export default async function PainelPage({ searchParams }: { searchParams: Promise<{ periodo?: string }> }) {
  const { periodo } = await searchParams;
  const period = parsePeriod(periodo);
  const { supabase, membership } = await requireStoreContext();
  const data = await getDashboardData(period, supabase, membership.org);

  const rows = data.series.map((d) => ({
    label: formatDayMonth(new Date(`${d.date}T12:00:00-03:00`)),
    views: d.views,
    contacts: d.contacts,
  }));

  const hasVehicles = data.vehicles.total > 0;
  const subtitle = hasVehicles
    ? `${data.vehicles.available} ${data.vehicles.available === 1 ? "veículo disponível" : "veículos disponíveis"} para o cliente tocar.`
    : "Nenhum veículo publicado ainda. Quando houver, as aberturas das etiquetas aparecem aqui.";

  return (
    <div className="mx-auto max-w-[88rem]">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h1 className="font-brand text-title font-semibold" style={{ fontStretch: "108%" }}>
            Painel
          </h1>
          <p className="mt-1 text-muted">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <ButtonLink href="/demo" variant="secondary">Ver a demonstração</ButtonLink>
          <ButtonLink href="/painel/veiculos/novo">Cadastrar veículo</ButtonLink>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedLinks
          label="Período"
          options={PERIODS.map((p) => ({ label: `${p} dias`, href: `/painel?periodo=${p}`, active: p === period }))}
        />
        <span className="text-small text-faint">Atualizado às {formatTime(new Date(data.generatedAt))}</span>
      </div>

      {/* Grade: principal (1fr) + lateral de 22,5rem (360px) com vão de 24px. A 1440px o canvas tem
          1152px, então a coluna principal fecha em 1152 - 360 - 24 = 768px. */}
      <div className="grid gap-6 min-[1180px]:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <KpiStrip
            items={[
              { label: "Veículos", value: data.vehicles.total, caption: `de ${data.plan.vehicleLimit} no plano` },
              { label: "Disponíveis", value: data.vehicles.available, caption: `${data.vehicles.reserved} reservados` },
              { label: "Vendidos", value: data.vehicles.sold, caption: "desde o início" },
              { label: "Visualizações", value: data.views, caption: `em ${period} dias` },
              { label: "Contatos", value: data.contacts, caption: `em ${period} dias` },
            ]}
          />
          <div className="grid flex-1 gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <ActivityChart rows={rows} period={period} />
            <TouchToContact
              views={data.views}
              whatsappClicks={data.whatsappClicks}
              contacts={data.contacts}
              origins={data.origins}
              period={period}
            />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <SetupPanel steps={data.setup} isAdmin={membership.role === "admin"} />
          <Panel title="Veículos mais acessados" outside meta={`${period} dias`}>
            {data.topVehicles.length === 0 ? (
              <EmptyLine>Nenhum veículo publicado ainda.</EmptyLine>
            ) : (
              <ol>
                {data.topVehicles.map((v) => (
                  <li key={v.slug} className="flex min-h-[2.8125rem] items-center justify-between border-t border-rule first:border-0">
                    <span>{v.title}</span>
                    <span className="num text-muted">{v.views}</span>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
          <Panel title="Atividade recente" outside>
            {data.recent.length === 0 ? (
              <EmptyLine>Aberturas de etiqueta e pedidos de contato aparecem aqui.</EmptyLine>
            ) : (
              <ul>
                {data.recent.map((a) => (
                  <li key={a.id} className="flex min-h-[2.8125rem] items-center justify-between gap-3 border-t border-rule first:border-0">
                    <span>{a.text}</span>
                    <span className="num shrink-0 text-small text-faint">{a.at}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
