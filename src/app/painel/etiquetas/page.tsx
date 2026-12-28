import type { Metadata } from "next";
import Link from "next/link";
import { CreateTagsForm } from "@/components/tags/CreateTagsForm";
import { CopyButton } from "@/components/ui/CopyButton";
import { Flash, ProvisionalNotice } from "@/components/ui/Flash";
import { Panel } from "@/components/ui/Panel";
import { requireStoreContext } from "@/lib/auth/context";
import { isProvisionalSite, tagName, tagUrl, type TagRow } from "@/lib/tags";
import { vehicleTitle } from "@/lib/vehicles";

export const metadata: Metadata = { title: "Etiquetas" };

export default async function EtiquetasPage({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const sp = await searchParams;
  const { supabase, membership } = await requireStoreContext();
  const isAdmin = membership.role === "admin";

  const { data } = await supabase
    .from("nfc_tags")
    .select("id, token, label, vehicle_id, linked_at, created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  const tags = (data ?? []) as TagRow[];

  const vehicleIds = [...new Set(tags.map((t) => t.vehicle_id).filter((x): x is string => Boolean(x)))];
  const titles = new Map<string, string>();
  if (vehicleIds.length) {
    const { data: vs } = await supabase.from("vehicles").select("id, brand, model, version, model_year").in("id", vehicleIds);
    for (const v of (vs ?? []) as { id: string; brand: string; model: string; version: string | null; model_year: number }[]) {
      titles.set(v.id, `${vehicleTitle(v)} ${v.model_year}`);
    }
  }
  const linked = tags.filter((t) => t.vehicle_id).length;

  return (
    <div className="max-w-[72rem]">
      <h1 className="font-brand text-title font-semibold" style={{ fontStretch: "108%" }}>
        Etiquetas
      </h1>
      <p className="mt-1 mb-5 text-muted">
        {tags.length} {tags.length === 1 ? "etiqueta" : "etiquetas"}, {linked} {linked === 1 ? "vinculada" : "vinculadas"}. Cada etiqueta tem um endereço curto que nunca muda: quando o carro é vendido, ligue a mesma etiqueta a outro veículo.
      </p>
      {isProvisionalSite() ? <ProvisionalNotice /> : null}
      <Flash ok={sp.ok} erro={sp.erro} />

      {isAdmin ? (
        <Panel title="Gerar etiquetas" className="mb-4">
          <CreateTagsForm />
        </Panel>
      ) : null}

      {tags.length === 0 ? (
        <div className="rounded-2xl bg-surface px-6 py-12 text-center">
          <p className="text-section font-semibold text-ink">Nenhuma etiqueta criada</p>
          <p className="mx-auto mt-1 max-w-[30rem] text-muted">
            {isAdmin ? "Gere a primeira etiqueta acima. Depois você grava o endereço dela num chip NFC ou imprime o QR Code." : "Peça a um administrador para gerar as etiquetas da loja."}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-surface px-5 py-2">
          <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] gap-x-4 py-3 text-small text-faint sm:grid">
            <span>Etiqueta</span>
            <span>Situação</span>
            <span className="w-[9.5rem]" />
          </div>
          <ul>
            {tags.map((t, i) => {
              const title = t.vehicle_id ? titles.get(t.vehicle_id) : null;
              return (
                <li key={t.id} className={`grid grid-cols-1 items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] ${i > 0 ? "border-t border-rule" : ""}`}>
                  <Link href={`/painel/etiquetas/${t.id}`} className="min-w-0">
                    <p className="truncate text-ink">{tagName(t)}</p>
                    <p className="num truncate text-small text-faint">{tagUrl(t.token, "nfc")}</p>
                  </Link>
                  <p className="min-w-0 truncate">
                    {t.vehicle_id ? (
                      <span className="inline-flex items-center gap-2 text-ink">
                        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-accent" />
                        <span className="truncate">{title ?? "Veículo vinculado"}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-2 text-muted">
                        <span aria-hidden="true" className="size-2 shrink-0 rounded-full border border-control" />
                        Disponível
                      </span>
                    )}
                  </p>
                  <div className="flex items-center gap-2 sm:w-[9.5rem] sm:justify-end">
                    <CopyButton text={tagUrl(t.token, "nfc")} label="Copiar" />
                    <Link href={`/painel/etiquetas/${t.id}`} className="inline-flex h-8 max-lg:h-11 items-center rounded-full px-3 text-[0.8125rem] text-muted transition-colors duration-150 hover:bg-raised hover:text-white">
                      Abrir
                    </Link>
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
