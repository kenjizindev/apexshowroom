import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteVehicleAction, setAccentColorAction, setPublishedAction, setVehicleStatusAction, updateVehicleAction } from "../actions";
import { DeleteVehicleButton } from "@/components/vehicles/DeleteVehicleButton";
import { LinkVehicleToTag } from "@/components/tags/TagLinkForms";
import { PhotoManager } from "@/components/vehicles/PhotoManager";
import { Model3DManager } from "@/components/vehicles/Model3DManager";
import { PublishedPill } from "@/components/vehicles/StatusPill";
import { VehicleForm } from "@/components/vehicles/VehicleForm";
import { Panel } from "@/components/ui/Panel";
import { unlinkTagAction } from "@/app/painel/etiquetas/actions";
import { requireStoreContext } from "@/lib/auth/context";
import { PAINTS } from "@/lib/color";
import { UUID_RE } from "@/lib/media";
import { tagName, type TagRow } from "@/lib/tags";
import {
  STATUS_LABEL, VEHICLE_COLUMNS, vehicleTitle, vehicleToForm, type ImageRow, type VehicleRow, type VehicleStatus,
} from "@/lib/vehicles";

export const metadata: Metadata = { title: "Veículo" };

const smallButton =
  "inline-flex h-9 items-center justify-center rounded-full border border-control px-4 text-[0.8125rem] font-medium text-ink transition-colors duration-150 hover:bg-raised";

export default async function VeiculoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ novo?: string; erro?: string; publicado?: string; despublicado?: string; cor?: string; ok?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  if (!UUID_RE.test(id)) notFound();

  const { supabase, membership } = await requireStoreContext();
  const [{ data: vehicleData }, { data: imageData }, { data: tagData }, { data: modelData }] = await Promise.all([
    supabase.from("vehicles").select(VEHICLE_COLUMNS).eq("id", id).maybeSingle(),
    supabase.from("vehicle_images").select("id, storage_path, position, is_cover").eq("vehicle_id", id).order("position", { ascending: true }),
    supabase.from("nfc_tags").select("id, token, label, vehicle_id, linked_at, created_at").order("created_at", { ascending: true }),
    supabase.from("vehicle_models_3d").select("exterior_path,interior_path").eq("vehicle_id", id).maybeSingle(),
  ]);
  if (!vehicleData) notFound();
  const v = vehicleData as unknown as VehicleRow;
  const images = (imageData ?? []) as ImageRow[];
  const allTags = (tagData ?? []) as TagRow[];
  const myTags = allTags.filter((t) => t.vehicle_id === v.id);
  const pickable = allTags.filter((t) => t.vehicle_id !== v.id).map((t) => ({ ...t, inUseByOther: t.vehicle_id !== null }));
  const title = vehicleTitle(v);
  const isAdmin = membership.role === "admin";
  const flash = sp.erro
    ? { error: true, text: sp.erro }
    : sp.novo
      ? { error: false, text: "Rascunho criado. Adicione as fotos e, quando estiver pronto, publique." }
      : sp.publicado
        ? { error: false, text: "Veículo publicado." }
        : sp.despublicado
          ? { error: false, text: "Veículo voltou para rascunho." }
          : sp.cor
            ? { error: false, text: "Cor de destaque salva." }
            : sp.ok === "vinculada"
              ? { error: false, text: "Etiqueta vinculada a este veículo." }
              : sp.ok === "desvinculada"
                ? { error: false, text: "Etiqueta desvinculada deste veículo." }
                : null;

  const swatches = [...PAINTS];
  if (v.accent_color && !swatches.some((p) => p.accent === v.accent_color)) {
    swatches.push({ id: "atual", name: "Cor atual", paint: v.accent_color, accent: v.accent_color });
  }

  return (
    <div className="mx-auto max-w-[88rem]">
      <div className="mb-5">
        <h1 className="font-brand text-title font-semibold" style={{ fontStretch: "108%" }}>
          {title}
        </h1>
        <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
          <span>{v.model_year}</span>
          <PublishedPill published={v.is_published} />
        </p>
      </div>

      {flash ? (
        <p role={flash.error ? "alert" : "status"} className={`mb-4 rounded-xl bg-surface px-4 py-3 text-[0.875rem] ${flash.error ? "text-negative" : "text-ink"}`}>
          {flash.text}
        </p>
      ) : null}

      <div className="grid gap-6 min-[1180px]:grid-cols-[minmax(0,1fr)_22.5rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Panel title="Fotos" meta="A primeira é a capa">
            <PhotoManager vehicleId={v.id} images={images} />
          </Panel>
          <Panel title="Modelos 3D reais" meta="Exterior e cabine em GLB">
            <Model3DManager vehicleId={v.id} models={(modelData as {exterior_path:string|null;interior_path:string|null}|null) ? {exterior:(modelData as any).exterior_path,interior:(modelData as any).interior_path} : {exterior:null,interior:null}} />
          </Panel>
          <VehicleForm
            action={updateVehicleAction.bind(null, v.id)}
            initial={vehicleToForm(v)}
            submitLabel="Salvar alterações"
            cancelHref="/painel/veiculos"
          />
        </div>

        <div className="flex min-w-0 flex-col gap-4 min-[1180px]:sticky min-[1180px]:top-8 min-[1180px]:self-start">
          <Panel title="Publicação" outside>
            <p className="text-muted">
              {v.is_published
                ? "Este veículo está publicado. Ao despublicar, ele volta a ser rascunho."
                : images.length === 0
                  ? "Adicione pelo menos uma foto para poder publicar."
                  : "Tudo certo para publicar. Você pode voltar para rascunho quando quiser."}
            </p>
            <form action={setPublishedAction.bind(null, v.id, !v.is_published, "edit")} className="mt-4">
              <button
                type="submit"
                disabled={!v.is_published && images.length === 0}
                className={
                  v.is_published
                    ? `${smallButton} w-full`
                    : "inline-flex h-9 w-full items-center justify-center rounded-full bg-primary px-4 text-[0.8125rem] font-medium text-primary-ink transition-colors duration-150 hover:bg-white/85 disabled:opacity-40"
                }
              >
                {v.is_published ? "Despublicar" : "Publicar veículo"}
              </button>
            </form>
            <div className="mt-4 flex flex-col gap-2">
              <Link href={`/previa/${v.id}`} target="_blank" className={`${smallButton} w-full`}>
                Ver pré-visualização
              </Link>
              {v.is_published ? (
                <Link href={`/v/${v.slug}`} target="_blank" className={`${smallButton} w-full`}>
                  Abrir a página pública
                </Link>
              ) : null}
            </div>
            <p className="mt-4 text-small text-faint">
              Endereço da página: <span className="break-all text-muted">/v/{v.slug}</span>
            </p>
          </Panel>

          <Panel title="Etiqueta NFC e QR Code" outside>
            {myTags.length > 0 ? (
              <ul className="mb-4 flex flex-col gap-2">
                {myTags.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3">
                    <Link href={`/painel/etiquetas/${t.id}`} className="min-w-0 truncate text-ink underline-offset-4 hover:underline">
                      {tagName(t)}
                    </Link>
                    <form action={unlinkTagAction.bind(null, t.id, `/painel/veiculos/${v.id}`)}>
                      <button type="submit" className="h-8 rounded-full border border-control px-3 text-small font-medium text-ink transition-colors duration-150 hover:bg-raised">
                        Desvincular
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mb-4 text-muted">Nenhuma etiqueta vinculada a este veículo.</p>
            )}
            {allTags.length === 0 ? (
              <p className="text-[0.875rem] text-muted">
                Ainda não há etiquetas.{" "}
                <Link href="/painel/etiquetas" className="text-ink underline underline-offset-4">
                  Criar etiquetas
                </Link>
              </p>
            ) : v.is_published ? (
              <LinkVehicleToTag vehicleId={v.id} to={`/painel/veiculos/${v.id}`} tags={pickable} published />
            ) : (
              <p className="text-[0.875rem] text-muted">Publique o veículo para poder vincular uma etiqueta.</p>
            )}
          </Panel>

          <Panel title="Situação" outside>
            <form action={setVehicleStatusAction.bind(null, v.id)} className="flex flex-wrap gap-2">
              {(Object.keys(STATUS_LABEL) as VehicleStatus[]).map((s) => (
                <button
                  key={s}
                  type="submit"
                  name="status"
                  value={s}
                  aria-pressed={v.status === s}
                  className={`inline-flex h-9 items-center rounded-full px-4 text-[0.8125rem] font-medium transition-colors duration-150 ${
                    v.status === s ? "bg-raised text-white" : "border border-control text-muted hover:bg-raised hover:text-white"
                  }`}
                >
                  {STATUS_LABEL[s]}
                </button>
              ))}
            </form>
          </Panel>

          <Panel title="Cor de destaque" outside>
            <form action={setAccentColorAction.bind(null, v.id, "edit")}>
              <p className="mb-3 text-muted">Por padrão vale a cor da loja. Escolha outra só para este veículo.</p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer">
                  <input type="radio" name="accent" value="" defaultChecked={!v.accent_color} className="peer sr-only" />
                  <span className="inline-flex h-8 items-center rounded-full border border-control px-3 text-small text-muted peer-checked:border-white peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-white">
                    Cor da loja
                  </span>
                </label>
                {swatches.map((p) => (
                  <label key={p.id} className="cursor-pointer" title={p.name}>
                    <input type="radio" name="accent" value={p.accent} defaultChecked={v.accent_color === p.accent} className="peer sr-only" aria-label={p.name} />
                    <span
                      className="block size-8 rounded-full ring-offset-2 ring-offset-[#111] peer-checked:ring-2 peer-checked:ring-white peer-focus-visible:ring-2 peer-focus-visible:ring-white"
                      style={{ background: p.paint, boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.18)" }}
                    />
                  </label>
                ))}
              </div>
              <button type="submit" className={`${smallButton} mt-4`}>
                Salvar cor
              </button>
            </form>
          </Panel>

          {isAdmin ? (
            <div>
              <DeleteVehicleButton id={v.id} title={title} />
              <p className="mt-2 text-small text-faint">Só o administrador exclui veículos.</p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
