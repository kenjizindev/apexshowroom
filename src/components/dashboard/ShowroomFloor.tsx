import Link from "next/link";
import { formatInt } from "@/lib/format";
import { mediaUrl } from "@/lib/vehicles";

export interface FloorCar {
  id: string | null;
  slug: string;
  title: string;
  views: number;
  cover: string | null;
}

/** O salão da loja: os carros que os clientes mais abriram, com foto e a parte de cada um no total de aberturas. */
export function ShowroomFloor({ cars, total, stock, hasVehicles }: { cars: FloorCar[]; total: number; stock: string; hasVehicles: boolean }) {
  const shown = cars.slice(0, 3);
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="text-section font-semibold text-ink">Mais abertos</h2>
        <span className="text-right text-small text-faint">{stock}</span>
      </div>
      <ul className="grid gap-2 sm:grid-cols-3 sm:gap-4">
        {shown.map((c) => (
          <li key={c.slug} className="min-w-0">
            <Link href={c.id ? `/painel/veiculos/${c.id}` : "/painel/veiculos"} className="group flex items-center overflow-hidden rounded-2xl bg-surface sm:block transition-colors duration-150 hover:bg-raised">
              <span className="block aspect-[4/3] w-28 shrink-0 overflow-hidden bg-raised sm:aspect-[16/10] sm:w-auto">
                {c.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={mediaUrl(c.cover)} alt="" className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]" />
                ) : (
                  <span className="grid size-full place-items-center text-muted">Sem foto</span>
                )}
              </span>
              <span className="block min-w-0 flex-1 px-4 sm:pb-4 sm:pt-3">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-ink">{c.title}</span>
                  <span className="num font-semibold text-ink">{formatInt(c.views)}</span>
                </span>
                <span className="mt-2.5 block h-1 overflow-hidden rounded-full bg-control">
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${total > 0 ? (c.views / total) * 100 : 0}%` }} />
                </span>
              </span>
            </Link>
          </li>
        ))}
        {shown.length < 3 ? (
          <li className={shown.length === 0 ? "sm:col-span-3" : shown.length === 1 ? "sm:col-span-2" : ""}>
            <Link
              href={hasVehicles ? "/painel/veiculos" : "/painel/veiculos/novo"}
              className="flex h-full min-h-32 flex-col justify-end rounded-2xl bg-surface p-4 transition-colors duration-150 hover:bg-raised"
            >
              <span className="text-section font-semibold text-ink">{hasVehicles ? "Ver todos os veículos" : "Cadastrar o primeiro carro"}</span>
              <span className="mt-1 text-muted">{hasVehicles ? "Publique e ligue uma etiqueta para o carro aparecer aqui." : "Com foto e etiqueta, ele aparece aqui assim que alguém abrir a página."}</span>
            </Link>
          </li>
        ) : null}
      </ul>
    </section>
  );
}
