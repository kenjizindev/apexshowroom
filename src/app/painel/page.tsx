import type { Metadata } from "next";
import { ActivityChart } from "@/components/dashboard/ActivityChart";
import { ShowroomFloor, type FloorCar } from "@/components/dashboard/ShowroomFloor";
import { SegmentedLinks } from "@/components/dashboard/SegmentedLinks";
import { TouchToContact } from "@/components/dashboard/TouchToContact";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyLine, Panel } from "@/components/ui/Panel";
import { PERIODS, getDashboardData, type Period } from "@/lib/dashboard";
import { requireStoreContext } from "@/lib/auth/context";
import { formatDayMonth, formatInt, formatTime } from "@/lib/format";
import type { ImageRow } from "@/lib/vehicles";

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
  const top = data.topVehicles[0];
  const subtitle = !hasVehicles
    ? "Nenhum veículo publicado ainda. Quando houver, as aberturas das etiquetas aparecem aqui."
    : top && top.views > 0
      ? `${top.title} foi o mais aberto: ${formatInt(top.views)} de ${formatInt(data.views)} páginas em ${period} dias.`
      : `Nenhuma página aberta nos últimos ${period} dias.`;
  const count = (n: number, one: string, many: string) => `${formatInt(n)} ${n === 1 ? one : many}`;
  const stock = [
    count(data.vehicles.available, "disponível", "disponíveis"),
    count(data.vehicles.reserved, "reservado", "reservados"),
    count(data.vehicles.sold, "vendido", "vendidos"),
  ].join(", ");

  // As capas dos carros mais abertos (o resumo do banco traz só o nome e o total).
  const slugs = data.topVehicles.slice(0, 3).map((v) => v.slug);
  const { data: found } = slugs.length
    ? await supabase.from("vehicles").select("id, slug, vehicle_images(storage_path, is_cover, position)").in("slug", slugs)
    : { data: [] };
  const bySlug = new Map(
    ((found ?? []) as unknown as { id: string; slug: string; vehicle_images: Pick<ImageRow, "storage_path" | "is_cover" | "position">[] }[]).map((v) => [v.slug, v]),
  );
  const cars: FloorCar[] = data.topVehicles.slice(0, 3).map((v) => {
    const row = bySlug.get(v.slug);
    const cover = [...(row?.vehicle_images ?? [])].sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.position - b.position)[0];
    return { id: row?.id ?? null, slug: v.slug, title: v.title, views: v.views, cover: cover?.storage_path ?? null };
  });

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

      {/* Grade: principal (1fr) + lateral de 20rem com vão de 16px, o mesmo vão em todos os cartões. */}
      <div className="grid gap-4 min-[1180px]:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <ShowroomFloor cars={cars} total={data.views} stock={stock} hasVehicles={hasVehicles} />
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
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

        <Panel title="Atividade recente" outside>
          {data.recent.length === 0 ? (
            <EmptyLine>Aberturas de etiqueta e pedidos de contato aparecem aqui.</EmptyLine>
          ) : (
            <ul className="-my-1">
              {data.recent.map((a) => (
                <li key={a.id} className="flex items-baseline justify-between gap-3 border-t border-rule py-3 first:border-0">
                  <span className="min-w-0">
                    <span className={`block ${a.kind === "lead" ? "font-medium text-ink" : "text-ink"}`}>{a.text}</span>
                    {a.vehicle ? <span className="block truncate text-small text-faint">{a.vehicle}</span> : null}
                  </span>
                  <span className="num shrink-0 text-small text-faint">{a.at}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
