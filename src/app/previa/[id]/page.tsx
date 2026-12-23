import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PreviewBar } from "@/components/showroom/PreviewBar";
import { VehicleShowroom } from "@/components/showroom/VehicleShowroom";
import { requireStoreContext } from "@/lib/auth/context";
import { UUID_RE } from "@/lib/media";
import { fetchPublicVehicle } from "@/lib/showroom";
import type { TagRow } from "@/lib/tags";

export const metadata: Metadata = { title: "Pré-visualização", robots: { index: false, follow: false } };

export default async function PreviaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erro?: string; cor?: string; publicado?: string; despublicado?: string; ok?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  if (!UUID_RE.test(id)) notFound();

  const { supabase } = await requireStoreContext();
  // O RLS só devolve o veículo se ele for de uma loja do usuário; a mesma função da página pública monta os dados.
  const { data: row } = await supabase.from("vehicles").select("slug, is_published, accent_color").eq("id", id).maybeSingle();
  if (!row) notFound();
  const r = row as { slug: string; is_published: boolean; accent_color: string | null };
  const v = await fetchPublicVehicle(supabase, r.slug);
  if (!v) notFound();

  const { data: tagData } = await supabase.from("nfc_tags").select("id, token, label, vehicle_id, linked_at, created_at").order("created_at", { ascending: true });
  const flash = sp.erro ?? (sp.ok === "vinculada" ? "Etiqueta vinculada a este veículo." : sp.ok === "desvinculada" ? "Etiqueta desvinculada." : undefined) ?? (sp.publicado ? "Veículo publicado." : sp.despublicado ? "Veículo voltou para rascunho." : undefined);
  return (
    <>
      <PreviewBar id={id} published={r.is_published} hasImages={v.images.length > 0} flash={flash} tags={(tagData ?? []) as TagRow[]} />
      <VehicleShowroom v={v} />
    </>
  );
}
