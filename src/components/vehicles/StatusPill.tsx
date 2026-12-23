import { STATUS_LABEL, type VehicleStatus } from "@/lib/vehicles";

const DOT: Record<VehicleStatus, string> = {
  available: "bg-positive",
  reserved: "bg-[#d9a441]",
  sold: "bg-faint",
};

/** Situação do veículo: ponto colorido e rótulo, sem fundo (a cor marca só o estado). */
export function StatusPill({ status }: { status: VehicleStatus }) {
  return (
    <span className="inline-flex items-center gap-2 text-ink">
      <span aria-hidden="true" className={`size-2 rounded-full ${DOT[status]}`} />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function PublishedPill({ published }: { published: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-muted">
      <span aria-hidden="true" className={`size-2 rounded-full ${published ? "bg-accent" : "border border-control"}`} />
      {published ? "Publicado" : "Rascunho"}
    </span>
  );
}
