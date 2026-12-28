import Link from "next/link";
import { setPublishedAction } from "@/app/painel/veiculos/actions";
import { unlinkTagAction } from "@/app/painel/etiquetas/actions";
import { LinkVehicleToTag } from "@/components/tags/TagLinkForms";
import { tagName, type TagRow } from "@/lib/tags";

/** Faixa do painel sobre a página real: confere o resultado e publica na mesma tela. */
export function PreviewBar({
  id,
  published,
  hasImages,
  flash,
  tags,
}: {
  id: string;
  published: boolean;
  hasImages: boolean;
  flash?: string;
  tags: TagRow[];
}) {
  return (
    <div className="z-50 lg:sticky lg:top-0 bg-[#111] text-[0.875rem] text-[#e6e6e3]">
      <div className="mx-auto flex max-w-[96rem] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2 lg:px-12">
        <p className="font-medium">{published ? "Página publicada, vista pela loja" : "Pré-visualização do rascunho"}</p>
        <Link href={`/painel/veiculos/${id}`} className="inline-flex items-center text-[#9d9d9a] transition-colors duration-150 hover:text-white max-lg:min-h-11">
          Voltar ao veículo
        </Link>
        <form action={setPublishedAction.bind(null, id, !published, "previa")} className="ml-auto">
          <button
            type="submit"
            disabled={!published && !hasImages}
            className={published ? "h-8 max-lg:h-11 rounded-full border border-control px-4 text-[0.8125rem] font-medium transition-colors duration-150 hover:bg-raised" : "h-8 max-lg:h-11 rounded-full bg-white px-4 text-[0.8125rem] font-medium text-black transition-colors duration-150 hover:bg-white/85 disabled:opacity-40"}
          >
            {published ? "Despublicar" : hasImages ? "Publicar veículo" : "Adicione uma foto para publicar"}
          </button>
        </form>
      </div>
      {published ? (
        <div className="mx-auto flex max-w-[96rem] flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-2 lg:px-12">
          <span className="text-[#9d9d9a]">Etiqueta NFC</span>
          {tags.filter((t) => t.vehicle_id === id).map((t) => (
            <form key={t.id} action={unlinkTagAction.bind(null, t.id, `/previa/${id}`)} className="flex items-center gap-2">
              <span>{tagName(t)}</span>
              <button type="submit" className="h-7 max-lg:h-11 rounded-full border border-control px-3 text-small font-medium transition-colors duration-150 hover:bg-raised">
                Desvincular
              </button>
            </form>
          ))}
          {tags.length === 0 ? (
            <Link href="/painel/etiquetas" className="underline underline-offset-4">
              Criar etiquetas
            </Link>
          ) : (
            <div className="min-w-0 max-sm:w-full sm:min-w-[18rem] sm:max-w-[28rem] sm:flex-1">
              <LinkVehicleToTag vehicleId={id} to={`/previa/${id}`} tags={tags.filter((t) => t.vehicle_id !== id).map((t) => ({ ...t, inUseByOther: t.vehicle_id !== null }))} published />
            </div>
          )}
        </div>
      ) : null}
      {flash ? (
        <p role="status" className="bg-[#1a1a1a] px-4 py-2 text-center text-[#e6e6e3]">
          {flash}
        </p>
      ) : null}
    </div>
  );
}
