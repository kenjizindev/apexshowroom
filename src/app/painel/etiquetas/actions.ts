"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { dbErrorMessage, fail, parseForm, type ActionState } from "@/lib/actions";
import { requireAdminContext, requireStoreContext } from "@/lib/auth/context";
import { UUID_RE } from "@/lib/media";
import { safeReturn } from "@/lib/tags";
import { createTagsSchema, renameTagSchema } from "@/lib/validation";

const listPath = "/painel/etiquetas";

/** Volta para a tela de origem com uma mensagem (ok= ou erro=). */
function done(to: string, query: string): never {
  const dest = safeReturn(to);
  redirect(`${dest}${dest.includes("?") ? "&" : "?"}${query}`);
}
const err = (to: string, message: string): never => done(to, `erro=${encodeURIComponent(message)}`);

export async function createTagsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, membership } = await requireAdminContext();
  const parsed = parseForm(createTagsSchema, formData, ["label", "quantity"]);
  if (!parsed.ok) return parsed.state;
  const { label, quantity } = parsed.data;

  const { count } = await supabase.from("nfc_tags").select("id", { count: "exact", head: true });
  const start = count ?? 0;
  const rows = Array.from({ length: quantity }, (_, i) => ({
    organization_id: membership.org.id,
    label: label ? (quantity > 1 ? `${label} ${i + 1}` : label) : `Etiqueta ${start + i + 1}`,
  }));
  const { error } = await supabase.from("nfc_tags").insert(rows);
  if (error) return fail(dbErrorMessage(error), parsed.values);

  revalidatePath(listPath);
  return { status: "success", message: quantity === 1 ? "Etiqueta criada." : `${quantity} etiquetas criadas.`, values: { label: "", quantity: "1" } };
}

async function link(tagId: string, vehicleId: string, to: string): Promise<never> {
  const { supabase } = await requireStoreContext();
  if (!UUID_RE.test(tagId) || !UUID_RE.test(vehicleId)) err(to, "Escolha um veículo.");
  const { data, error } = await supabase.from("nfc_tags").update({ vehicle_id: vehicleId }).eq("id", tagId).select("id");
  if (error) err(to, dbErrorMessage(error));
  if (!data?.length) err(to, "Etiqueta não encontrada ou sem permissão.");
  revalidatePath(listPath);
  return done(to, "ok=vinculada");
}

/** Na tela da etiqueta: escolhe o veículo. */
export async function linkTagAction(tagId: string, to: string, formData: FormData): Promise<void> {
  await link(tagId, String(formData.get("vehicle") ?? ""), to);
}

/** Na tela do veículo ou na pré-visualização: escolhe a etiqueta. */
export async function linkVehicleToTagAction(vehicleId: string, to: string, formData: FormData): Promise<void> {
  await link(String(formData.get("tag") ?? ""), vehicleId, to);
}

export async function unlinkTagAction(tagId: string, to: string): Promise<void> {
  const { supabase } = await requireStoreContext();
  const { data, error } = await supabase.from("nfc_tags").update({ vehicle_id: null }).eq("id", tagId).select("id");
  if (error) err(to, dbErrorMessage(error));
  if (!data?.length) err(to, "Etiqueta não encontrada ou sem permissão.");
  revalidatePath(listPath);
  done(to, "ok=desvinculada");
}

export async function renameTagAction(tagId: string, to: string, formData: FormData): Promise<void> {
  const { supabase } = await requireStoreContext();
  const parsed = renameTagSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) err(to, parsed.error.issues[0]?.message ?? "Nome inválido.");
  const label = parsed.success ? parsed.data.label : "";
  const { data, error } = await supabase.from("nfc_tags").update({ label: label || null }).eq("id", tagId).select("id");
  if (error) err(to, dbErrorMessage(error));
  if (!data?.length) err(to, "Etiqueta não encontrada ou sem permissão.");
  revalidatePath(listPath);
  done(to, "ok=renomeada");
}

export async function deleteTagAction(tagId: string): Promise<void> {
  const { supabase } = await requireAdminContext();
  const { data, error } = await supabase.from("nfc_tags").delete().eq("id", tagId).select("id");
  if (error) err(listPath, dbErrorMessage(error));
  if (!data?.length) err(listPath, "Etiqueta não encontrada ou sem permissão.");
  revalidatePath(listPath);
  done(listPath, "ok=excluida");
}
