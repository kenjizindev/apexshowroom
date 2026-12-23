"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { dbErrorMessage, fail, type ActionState } from "@/lib/actions";
import { requireAdminContext, requireStoreContext } from "@/lib/auth/context";
import { readableOnGround } from "@/lib/color";
import { parseVehicleForm, toDbRow } from "@/lib/vehicle-validation";
import { MEDIA_BUCKET, type VehicleStatus } from "@/lib/vehicles";

const base = "/painel/veiculos";
type From = "edit" | "previa";

/** Volta para a tela de onde veio a ação (edição do veículo ou pré-visualização). */
const go = (id: string, from: From, query: string): never => redirect(from === "previa" ? `/previa/${id}?${query}` : `${base}/${id}?${query}`);

type Client = Awaited<ReturnType<typeof requireStoreContext>>["supabase"];

/** A página pública é guardada em cache; ao mudar qualquer coisa do veículo, renova na hora. */
async function refreshPublicPage(supabase: Client, vehicleId: string) {
  const { data } = await supabase.from("vehicles").select("slug").eq("id", vehicleId).maybeSingle();
  if (data) revalidatePath(`/v/${(data as { slug: string }).slug}`);
}

export async function createVehicleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, membership } = await requireStoreContext();
  const parsed = parseVehicleForm(formData);
  if (!parsed.ok) return parsed.state;

  const { data, error } = await supabase
    .from("vehicles")
    .insert({ organization_id: membership.org.id, ...toDbRow(parsed.data, parsed.hidden) })
    .select("id")
    .single();
  if (error) return fail(dbErrorMessage(error), parsed.values);

  revalidatePath(base);
  redirect(`${base}/${(data as { id: string }).id}?novo=1`);
}

export async function updateVehicleAction(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireStoreContext();
  const parsed = parseVehicleForm(formData);
  if (!parsed.ok) return parsed.state;

  const { data, error } = await supabase.from("vehicles").update(toDbRow(parsed.data, parsed.hidden)).eq("id", id).select("id");
  if (error) return fail(dbErrorMessage(error), parsed.values);
  if (!data?.length) return fail("Veículo não encontrado ou sem permissão para editar.", parsed.values);

  revalidatePath(base);
  revalidatePath(`${base}/${id}`);
  await refreshPublicPage(supabase, id);
  return { status: "success", message: "Alterações salvas.", values: parsed.values };
}

export async function setVehicleStatusAction(id: string, formData: FormData): Promise<void> {
  const { supabase } = await requireStoreContext();
  const status = String(formData.get("status") ?? "") as VehicleStatus;
  if (!["available", "reserved", "sold"].includes(status)) go(id, "edit", "erro=" + encodeURIComponent("Situação inválida."));
  const { error } = await supabase.from("vehicles").update({ status }).eq("id", id);
  if (error) go(id, "edit", "erro=" + encodeURIComponent(dbErrorMessage(error)));
  revalidatePath(base);
  revalidatePath(`${base}/${id}`);
  await refreshPublicPage(supabase, id);
}

export async function setPublishedAction(id: string, publish: boolean, from: From, _formData?: FormData): Promise<void> {
  const { supabase } = await requireStoreContext();
  const { error } = await supabase.from("vehicles").update({ is_published: publish }).eq("id", id);
  if (error) go(id, from, "erro=" + encodeURIComponent(dbErrorMessage(error)));
  revalidatePath(base);
  revalidatePath(`${base}/${id}`);
  await refreshPublicPage(supabase, id);
  go(id, from, publish ? "publicado=1" : "despublicado=1");
}

export async function setAccentColorAction(id: string, from: From, formData: FormData): Promise<void> {
  const { supabase } = await requireStoreContext();
  const raw = String(formData.get("accent") ?? "").trim().toLowerCase();
  if (raw !== "" && (!/^#[0-9a-f]{6}$/.test(raw) || !readableOnGround(raw))) go(id, from, "erro=" + encodeURIComponent("Cor inválida para o fundo escuro."));
  const { error } = await supabase.from("vehicles").update({ accent_color: raw === "" ? null : raw }).eq("id", id);
  if (error) go(id, from, "erro=" + encodeURIComponent(dbErrorMessage(error)));
  revalidatePath(`${base}/${id}`);
  await refreshPublicPage(supabase, id);
  go(id, from, "cor=1");
}

export async function deleteVehicleAction(id: string): Promise<void> {
  const { supabase } = await requireAdminContext();
  const { data: images } = await supabase.from("vehicle_images").select("storage_path").eq("vehicle_id", id);
  const { data: frames } = await supabase.from("vehicle_360_frames").select("storage_path").eq("vehicle_id", id);
  const { data: models } = await supabase.from("vehicle_models_3d").select("exterior_path,interior_path").eq("vehicle_id", id).maybeSingle();
  const { data: before } = await supabase.from("vehicles").select("slug").eq("id", id).maybeSingle();
  const { data, error } = await supabase.from("vehicles").delete().eq("id", id).select("id");
  if (error) go(id, "edit", "erro=" + encodeURIComponent(dbErrorMessage(error)));
  if (!data?.length) go(id, "edit", "erro=" + encodeURIComponent("Veículo não encontrado ou sem permissão para excluir."));
  const paths = ((images ?? []) as { storage_path: string }[]).map((i) => i.storage_path);
  if (paths.length) await supabase.storage.from(MEDIA_BUCKET).remove(paths);
  const framePaths = ((frames ?? []) as { storage_path: string }[]).map((f) => f.storage_path);
  if (framePaths.length) await supabase.storage.from("vehicle-360").remove(framePaths);
  const modelPaths = [models?.exterior_path, models?.interior_path].filter((p): p is string => Boolean(p));
  if (modelPaths.length) await supabase.storage.from("vehicle-models").remove(modelPaths);
  revalidatePath(base);
  if (before) revalidatePath(`/v/${(before as { slug: string }).slug}`);
  redirect(`${base}?excluido=1`);
}

/* ------------------------------------------------------------------ fotos (chamadas pelo componente de galeria) */
export interface PhotoResult {
  ok: boolean;
  message?: string;
}

async function vehicleOfImage(supabase: Client, imageId: string) {
  const { data } = await supabase.from("vehicle_images").select("vehicle_id, storage_path").eq("id", imageId).maybeSingle();
  return data as { vehicle_id: string; storage_path: string } | null;
}

export async function setCoverAction(imageId: string): Promise<PhotoResult> {
  const { supabase } = await requireStoreContext();
  const img = await vehicleOfImage(supabase, imageId);
  const { error } = await supabase.rpc("set_cover_image", { p_image: imageId });
  if (error) return { ok: false, message: dbErrorMessage(error) };
  if (img) await refreshPublicPage(supabase, img.vehicle_id);
  return { ok: true };
}

export async function reorderImagesAction(vehicleId: string, ids: string[]): Promise<PhotoResult> {
  const { supabase } = await requireStoreContext();
  const { error } = await supabase.rpc("reorder_vehicle_images", { p_vehicle: vehicleId, p_ids: ids });
  if (error) return { ok: false, message: "Não foi possível reordenar. Recarregue a página e tente de novo." };
  await refreshPublicPage(supabase, vehicleId);
  return { ok: true };
}

export async function deleteImageAction(imageId: string): Promise<PhotoResult> {
  const { supabase } = await requireStoreContext();
  const img = await vehicleOfImage(supabase, imageId);
  if (!img) return { ok: false, message: "Foto não encontrada." };
  const { error } = await supabase.from("vehicle_images").delete().eq("id", imageId);
  if (error) return { ok: false, message: dbErrorMessage(error) };
  await supabase.storage.from(MEDIA_BUCKET).remove([img.storage_path]);
  await refreshPublicPage(supabase, img.vehicle_id);
  return { ok: true };
}
