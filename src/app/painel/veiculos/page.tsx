import type { Metadata } from "next";
import Link from "next/link";
import { SegmentedLinks } from "@/components/dashboard/SegmentedLinks";
import { PublishedPill, StatusPill } from "@/components/vehicles/StatusPill";
import { ButtonLink } from "@/components/ui/Button";
import { requireStoreContext } from "@/lib/auth/context";
import { formatKm, formatPrice, mediaUrl, vehicleTitle, type ImageRow, type VehicleStatus } from "@/lib/vehicles";

export const metadata: Metadata = { title: "Veículos" };

interface Row {
  id: string;
  status: VehicleStatus;
  is_published: boolean;
  brand: string;
  model: string;
  version: string | null;
  model_year: number;
  mileage_km: number | null;
  price: number | null;
  vehicle_images: Pick<ImageRow, "storage_path" | "is_cover" | "position">[];
}

const FILTERS = [
  { id: "todos", label: "Todos" },
  { id: "available", label: "Disponíveis" },
  { id: "reserved", label: "Reservados" },
  { id: "sold", label: "Vendidos" },
  { id: "rascunho", label: "Rascunhos" },
] as const;

export default async function VeiculosPage({ searchParams }: { searchParams: Promise<{ q?: string; s?: string; excluido?: string }> }) {
  const { q = "", s = "todos", excluido } = await searchParams;
  const { supabase, membership } = await requireStoreContext();
  const limit = membership.org.vehicle_limit;

  let query = supabase
    .from("vehicles")
    .select("id, status, is_published, brand, model, version, model_year, mileage_km, price, vehicle_images(storage_path, is_cover, position)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (["available", "reserved", "sold"].includes(s)) query = query.eq("status", s);
  if (s === "rascunho") query = query.eq("is_published", false);
  const safe = q.replace(/[,()*%\\]/g, " ").trim().slice(0, 60);
  if (safe) query = query.or(`brand.ilike.%${safe}%,model.ilike.%${safe}%,version.ilike.%${safe}%`);

  const [{ data }, { count }] = await Promise.all([
    query,
    supabase.from("vehicles").select("id", { count: "exact", head: true }),
  ]);
  const rows = (data ?? []) as unknown as Row[];
  const total = count ?? 0;
  const atLimit = total >= limit;
  const href = (filter: string) => `/painel/veiculos?${new URLSearchParams({ ...(safe ? { q: safe } : {}), s: filter })}`;
  const filtered = safe !== "" || s !== "todos";

  return (
    <div className="mx-auto max-w-[88rem]">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div>
          <h1 className="font-brand text-title font-semibold" style={{ fontStretch: "108%" }}>
            Veículos
          </h1>
          <p className="mt-1 text-muted">
            {total} de {limit} veículos no plano.
            {atLimit ? " Você atingiu o limite: exclua um veículo ou fale com a gente para ampliar o plano." : ""}
          </p>
        </div>
        {atLimit ? null : <ButtonLink href="/painel/veiculos/novo">Cadastrar veículo</ButtonLink>}
      </div>

      {excluido ? (
        <p role="status" className="mb-4 rounded-xl bg-surface px-4 py-3 text-[0.875rem] text-ink">
          Veículo excluído.
        </p>
      ) : null}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedLinks label="Filtrar por situação" options={FILTERS.map((f) => ({ label: f.label, href: href(f.id), active: f.id === s }))} />
        <form action="/painel/veiculos" className="flex items-center gap-2 max-sm:w-full">
          {s !== "todos" ? <input type="hidden" name="s" value={s} /> : null}
          <label htmlFor="busca" className="sr-only">
            Buscar por marca, modelo ou versão
          </label>
          <input id="busca" name="q" defaultValue={safe} placeholder="Buscar veículo" className="h-9 max-lg:h-11 w-56 min-w-0 max-sm:flex-1 rounded-full bg-surface px-4 text-[0.875rem] text-ink placeholder:text-faint" />
          <button type="submit" className="h-9 max-lg:h-11 rounded-full border border-control px-4 text-[0.8125rem] font-medium text-ink transition-colors duration-150 hover:bg-raised">
            Buscar
          </button>
        </form>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl bg-surface px-6 py-12 text-center">
          <p className="text-section font-semibold text-ink">{filtered ? "Nenhum veículo encontrado" : "Nenhum veículo cadastrado"}</p>
          <p className="mx-auto mt-1 max-w-[28rem] text-muted">
            {filtered
              ? "Ajuste a busca ou o filtro para ver outros veículos."
              : "Cadastre o primeiro veículo, adicione as fotos e publique para gerar a página dele."}
          </p>
          <div className="mt-5 flex justify-center">
            {filtered ? <ButtonLink href="/painel/veiculos" variant="secondary">Limpar filtros</ButtonLink> : <ButtonLink href="/painel/veiculos/novo">Cadastrar o primeiro veículo</ButtonLink>}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-surface px-5 py-2">
          <div className="hidden grid-cols-[7rem_minmax(0,1fr)_8rem_8rem_7rem] gap-x-6 py-3 text-small text-faint sm:grid">
            <span aria-hidden="true" />
            <span>Veículo</span>
            <span className="text-right">Preço</span>
            <span>Situação</span>
            <span>Página</span>
          </div>
          <ul>
            {rows.map((v, i) => {
              const imgs = [...v.vehicle_images].sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.position - b.position);
              const cover = imgs[0];
              return (
                <li key={v.id} className={i > 0 ? "border-t border-rule" : ""}>
                  <Link
                    href={`/painel/veiculos/${v.id}`}
                    className="-mx-2 grid grid-cols-[7rem_minmax(0,1fr)] items-center rounded-xl px-2 transition-colors duration-150 hover:bg-raised/50 gap-x-4 gap-y-1 py-3 sm:gap-x-6 sm:grid-cols-[7rem_minmax(0,1fr)_8rem_8rem_7rem]"
                  >
                    <div className="row-span-2 aspect-[4/3] overflow-hidden rounded-lg bg-raised sm:row-span-1">
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={mediaUrl(cover.storage_path)} alt="" loading="lazy" className="size-full object-cover" />
                      ) : (
                        <span className="grid size-full place-items-center text-small text-muted">Sem foto</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[1rem] font-medium leading-snug text-ink max-sm:line-clamp-2 sm:truncate">{vehicleTitle(v)}</p>
                      <p className="truncate text-small text-faint">
                        {v.model_year}
                        {v.mileage_km !== null ? `, ${formatKm(v.mileage_km)}` : ""}
                      </p>
                    </div>
                    <div className="col-start-2 flex flex-wrap items-center gap-x-4 gap-y-1 sm:contents">
                      <span className="num text-ink sm:text-right">{v.price !== null ? formatPrice(v.price) : <span className="text-faint">Sem preço</span>}</span>
                      <StatusPill status={v.status} />
                      <PublishedPill published={v.is_published} />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
