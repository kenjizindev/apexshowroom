import { linkTagAction, linkVehicleToTagAction } from "@/app/painel/etiquetas/actions";
import { inputClass } from "@/components/auth/form-parts";
import { tagName, type TagRow } from "@/lib/tags";

const bigButton =
  "inline-flex h-9 max-lg:h-11 shrink-0 items-center justify-center rounded-full bg-primary px-4 text-[0.8125rem] font-medium text-primary-ink transition-colors duration-150 hover:bg-white/85 disabled:opacity-40";

/** Na tela da etiqueta: escolher o veículo (só publicados). */
export function LinkTagToVehicle({
  tagId,
  to,
  vehicles,
  currentVehicleId,
}: {
  tagId: string;
  to: string;
  vehicles: { id: string; title: string }[];
  currentVehicleId: string | null;
}) {
  if (vehicles.length === 0) return <p className="text-muted">Nenhum veículo publicado ainda. Publique um veículo para poder vincular esta etiqueta.</p>;
  return (
    <form action={linkTagAction.bind(null, tagId, to)} className="flex flex-wrap items-center gap-2">
      <label htmlFor={`veh-${tagId}`} className="sr-only">
        Veículo
      </label>
      <select id={`veh-${tagId}`} name="vehicle" defaultValue={currentVehicleId ?? ""} required className={`${inputClass} h-10 min-w-0 flex-1 basis-56`}>
        <option value="" disabled>
          Escolha um veículo publicado
        </option>
        {vehicles.map((v) => (
          <option key={v.id} value={v.id}>
            {v.title}
          </option>
        ))}
      </select>
      <button type="submit" className={bigButton}>
        {currentVehicleId ? "Trocar de veículo" : "Vincular"}
      </button>
    </form>
  );
}

/** Na tela do veículo e na pré-visualização: escolher a etiqueta. */
export function LinkVehicleToTag({
  vehicleId,
  to,
  tags,
  published,
}: {
  vehicleId: string;
  to: string;
  tags: (TagRow & { inUseByOther: boolean })[];
  published: boolean;
}) {
  if (tags.length === 0) return null;
  return (
    <form action={linkVehicleToTagAction.bind(null, vehicleId, to)} className="flex flex-wrap items-center gap-2">
      <label htmlFor={`tag-${vehicleId}`} className="sr-only">
        Etiqueta
      </label>
      <select id={`tag-${vehicleId}`} name="tag" defaultValue="" required disabled={!published} className={`${inputClass} h-10 min-w-0 flex-1 basis-44`}>
        <option value="" disabled>
          Escolha uma etiqueta
        </option>
        {tags.map((t) => (
          <option key={t.id} value={t.id}>
            {tagName(t)}
            {t.inUseByOther ? " (em outro veículo: será movida)" : t.vehicle_id ? "" : " (livre)"}
          </option>
        ))}
      </select>
      <button type="submit" disabled={!published} className={bigButton}>
        Vincular etiqueta
      </button>
    </form>
  );
}
