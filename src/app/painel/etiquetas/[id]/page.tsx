import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteTagAction, renameTagAction, unlinkTagAction } from "../actions";
import { Field } from "@/components/auth/form-parts";
import { LinkTagToVehicle } from "@/components/tags/TagLinkForms";
import { NfcWriter } from "@/components/tags/NfcWriter";
import { CopyButton } from "@/components/ui/CopyButton";
import { ConfirmForm } from "@/components/ui/ConfirmForm";
import { Flash, ProvisionalNotice } from "@/components/ui/Flash";
import { Panel } from "@/components/ui/Panel";
import { requireStoreContext } from "@/lib/auth/context";
import { UUID_RE } from "@/lib/media";
import { isProvisionalSite, tagName, tagUrl, type TagRow } from "@/lib/tags";
import { STATUS_LABEL, vehicleTitle, type VehicleStatus } from "@/lib/vehicles";

export const metadata: Metadata = { title: "Etiqueta" };

const smallButton =
  "inline-flex h-9 max-lg:h-11 items-center justify-center rounded-full border border-control px-4 text-[0.8125rem] font-medium text-ink transition-colors duration-150 hover:bg-raised";

export default async function EtiquetaDetalhePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; erro?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  if (!UUID_RE.test(id)) notFound();
  const { supabase, membership } = await requireStoreContext();
  const isAdmin = membership.role === "admin";

  const { data } = await supabase.from("nfc_tags").select("id, token, label, vehicle_id, linked_at, created_at").eq("id", id).maybeSingle();
  if (!data) notFound();
  const tag = data as TagRow;
  const here = `/painel/etiquetas/${id}`;
  const nfcUrl = tagUrl(tag.token, "nfc");
  const qrUrl = tagUrl(tag.token, "qr");

  const { data: published } = await supabase
    .from("vehicles")
    .select("id, brand, model, version, model_year, status, slug, is_published")
    .eq("is_published", true)
    .order("created_at", { ascending: false });
  const options = ((published ?? []) as { id: string; brand: string; model: string; version: string | null; model_year: number; status: VehicleStatus; slug: string }[]).map((v) => ({
    id: v.id,
    title: `${vehicleTitle(v)} ${v.model_year}${v.status === "available" ? "" : `, ${STATUS_LABEL[v.status].toLowerCase()}`}`,
    slug: v.slug,
  }));
  const current = options.find((o) => o.id === tag.vehicle_id);
  // Ligada a um veículo que voltou para rascunho: o endereço mostra a página neutra da loja.
  let currentDraft: string | null = null;
  if (tag.vehicle_id && !current) {
    const { data: v } = await supabase.from("vehicles").select("brand, model, version, model_year").eq("id", tag.vehicle_id).maybeSingle();
    if (v) currentDraft = `${vehicleTitle(v as { brand: string; model: string; version: string | null })} ${(v as { model_year: number }).model_year}`;
  }

  return (
    <div className="max-w-[72rem]">
      <p className="mb-1 text-[0.875rem]">
        <Link href="/painel/etiquetas" className="text-muted transition-colors duration-150 hover:text-white">
          Etiquetas
        </Link>
      </p>
      <h1 className="font-brand text-title font-semibold" style={{ fontStretch: "108%" }}>
        {tagName(tag)}
      </h1>
      <p className="mt-1 mb-5 text-muted">{tag.vehicle_id ? "Vinculada" : "Disponível"}</p>
      {isProvisionalSite() ? <ProvisionalNotice /> : null}
      <Flash ok={sp.ok} erro={sp.erro} />

      <div className="grid gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <Panel title="QR Code" className="lg:self-start">
          <div className="rounded-xl bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/painel/etiquetas/${id}/qr?format=svg`} alt={`QR Code da etiqueta ${tagName(tag)}`} width={640} height={640} className="block h-auto w-full" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={`/painel/etiquetas/${id}/qr?format=png&download=1`} className={smallButton}>
              Baixar PNG
            </a>
            <a href={`/painel/etiquetas/${id}/qr?format=svg&download=1`} className={smallButton}>
              Baixar SVG
            </a>
          </div>
          <p className="mt-3 text-small text-faint">Para impressão, prefira o SVG: não perde nitidez em nenhum tamanho. Imprima com pelo menos 3 cm de lado.</p>
        </Panel>

        <div className="flex min-w-0 flex-col gap-4">
          <Panel title="Gravar no chip NFC">
            <NfcWriter url={nfcUrl} provisional={isProvisionalSite()} />
          </Panel>

          <Panel title="Endereços da etiqueta">
            <p className="text-small text-faint">Para gravar no chip NFC</p>
            <p className="num mt-1 break-all text-[1.0625rem] text-ink">{nfcUrl}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <CopyButton text={nfcUrl} label="Copiar endereço do chip" />
              <a href={`/t/${tag.token}`} target="_blank" rel="noopener noreferrer" className={smallButton}>
                Testar o endereço
              </a>
            </div>
            <p className="mt-5 text-small text-faint">Gravado no QR Code (já vem pronto nos downloads ao lado)</p>
            <p className="num mt-1 break-all text-[0.9375rem] text-muted">{qrUrl}</p>
            <p className="mt-3 text-small text-faint">
              O trecho <span className="num">?via=…</span> só diz à loja se o cliente chegou por NFC ou QR Code nas métricas. O endereço da etiqueta nunca muda, mesmo quando ela troca de carro. O teste acima abre sem esse trecho e por isso não conta como acesso por NFC.
            </p>
          </Panel>

          <Panel title="Veículo vinculado">
            {tag.vehicle_id ? (
              <p className="mb-3 text-ink">
                {current ? (
                  <Link href={`/painel/veiculos/${current.id}`} className="underline underline-offset-4">
                    {current.title}
                  </Link>
                ) : (
                  (currentDraft ?? "Veículo vinculado")
                )}
              </p>
            ) : (
              <p className="mb-3 text-muted">Nenhum veículo. Quem tocar nesta etiqueta verá a página de contato da loja.</p>
            )}
            {currentDraft ? <p className="mb-3 text-[0.875rem] text-muted">Esse veículo voltou para rascunho: enquanto isso, a etiqueta mostra a página de contato da loja.</p> : null}
            <LinkTagToVehicle tagId={id} to={here} vehicles={options} currentVehicleId={current?.id ?? null} />
            {tag.vehicle_id ? (
              <form action={unlinkTagAction.bind(null, id, here)} className="mt-3">
                <button type="submit" className={smallButton}>
                  Desvincular
                </button>
              </form>
            ) : null}
          </Panel>

          <Panel title="Nome da etiqueta">
            <form action={renameTagAction.bind(null, id, here)} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <Field label="Nome" name="label" defaultValue={tag.label ?? ""} placeholder="Ex.: Vitrine 1" />
              <button type="submit" className={`${smallButton} h-11`}>
                Salvar nome
              </button>
            </form>
          </Panel>

          <Panel title="Gravar com um aplicativo (iPhone e outros)">
            <ol className="flex list-decimal flex-col gap-2 pl-5 text-muted marker:text-faint">
              <li>No celular, abra um aplicativo gratuito de gravação NFC (por exemplo, o NFC Tools, para Android e iPhone).</li>
              <li>Escolha gravar um registro do tipo <span className="text-ink">URL</span> e cole o <span className="text-ink">endereço do chip</span> acima (o que termina em ?via=nfc).</li>
              <li>Encoste o celular no chip para gravar e depois toque nele de novo para testar: deve abrir a página do veículo.</li>
              <li>Só trave o chip contra regravação depois de testar, porque travar não tem volta.</li>
            </ol>
          </Panel>

          {isAdmin ? (
            <div>
              <ConfirmForm action={deleteTagAction.bind(null, id)} message="Excluir esta etiqueta? O endereço dela deixa de funcionar e quem já gravou o chip ou imprimiu o QR Code precisará refazer.">
                <button type="submit" className="h-9 max-lg:h-11 rounded-full border border-control px-4 text-[0.8125rem] font-medium text-negative transition-colors duration-150 hover:bg-raised">
                  Excluir etiqueta
                </button>
              </ConfirmForm>
              <p className="mt-2 text-small text-faint">Só o administrador exclui etiquetas.</p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
