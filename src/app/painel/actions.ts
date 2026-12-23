"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { dbErrorMessage, fail, parseForm, siteOrigin, type ActionState } from "@/lib/actions";
import { requireAdminContext } from "@/lib/auth/context";
import { inviteSchema, organizationSchema } from "@/lib/validation";

const emptyToNull = (v: string | undefined) => (v && v.length > 0 ? v : null);

export async function updateOrganizationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, membership } = await requireAdminContext();
  const keep = ["name", "phone", "whatsapp", "address", "instagram", "description", "brandColor"];
  const parsed = parseForm(organizationSchema, formData, keep);
  if (!parsed.ok) return parsed.state;
  const v = parsed.data;

  const { data, error } = await supabase
    .from("organizations")
    .update({
      name: v.name,
      phone: emptyToNull(v.phone),
      whatsapp: emptyToNull(v.whatsapp),
      address: emptyToNull(v.address),
      instagram: emptyToNull(v.instagram),
      description: emptyToNull(v.description),
      brand_color: v.brandColor.toLowerCase(),
    })
    .eq("id", membership.org.id)
    .select("id");
  if (error) return fail(dbErrorMessage(error), parsed.values);
  if (!data?.length) return fail("Você não tem permissão para alterar os dados da loja.", parsed.values);

  revalidatePath("/painel", "layout");
  revalidatePath("/v/[slug]", "page");
  return { status: "success", message: "Dados da loja salvos.", values: parsed.values };
}

export async function createInvitationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, membership } = await requireAdminContext();
  const parsed = parseForm(inviteSchema, formData, ["email", "role"]);
  if (!parsed.ok) return parsed.state;

  // Aviso antecipado do limite do plano (o banco também confere ao aceitar o convite).
  const [{ count: members }, { count: pending }] = await Promise.all([
    supabase.from("organization_members").select("user_id", { count: "exact", head: true }).eq("organization_id", membership.org.id),
    supabase.from("invitations").select("id", { count: "exact", head: true }).eq("organization_id", membership.org.id).is("accepted_at", null).gt("expires_at", new Date().toISOString()),
  ]);
  if ((members ?? 0) + (pending ?? 0) >= membership.org.user_limit) {
    return fail("Você atingiu o limite de usuários do seu plano (contando os convites pendentes).", parsed.values);
  }

  const { data, error } = await supabase
    .from("invitations")
    .insert({ organization_id: membership.org.id, email: parsed.data.email, role: parsed.data.role })
    .select("token")
    .single();
  if (error) {
    if (error.code === "23505") return fail("Já existe um convite pendente para este e-mail.", parsed.values);
    return fail(dbErrorMessage(error), parsed.values);
  }

  revalidatePath("/painel/equipe");
  const link = `${await siteOrigin()}/convite/${(data as { token: string }).token}`;
  return {
    status: "success",
    message: `Convite criado para ${parsed.data.email}. Envie o link abaixo por WhatsApp ou e-mail; ele vale por 7 dias.`,
    data: { link },
  };
}

function backWithError(message: string): never {
  redirect(`/painel/equipe?erro=${encodeURIComponent(message)}`);
}

export async function revokeInvitationAction(formData: FormData): Promise<void> {
  const { supabase } = await requireAdminContext();
  const id = String(formData.get("id") ?? "");
  const { error } = await supabase.from("invitations").delete().eq("id", id);
  if (error) backWithError(dbErrorMessage(error));
  revalidatePath("/painel/equipe");
}

export async function removeMemberAction(formData: FormData): Promise<void> {
  const { supabase, membership, user } = await requireAdminContext();
  const userId = String(formData.get("user_id") ?? "");
  if (userId === user.id) backWithError("Você não pode remover a si mesmo por aqui.");
  const { error } = await supabase.from("organization_members").delete().eq("organization_id", membership.org.id).eq("user_id", userId);
  if (error) backWithError(dbErrorMessage(error));
  revalidatePath("/painel/equipe");
}

export async function changeRoleAction(formData: FormData): Promise<void> {
  const { supabase, membership, user } = await requireAdminContext();
  const userId = String(formData.get("user_id") ?? "");
  const role = String(formData.get("role") ?? "");
  if (role !== "admin" && role !== "staff") backWithError("Papel inválido.");
  if (userId === user.id) backWithError("Peça a outro administrador para alterar o seu papel.");
  const { error } = await supabase.from("organization_members").update({ role }).eq("organization_id", membership.org.id).eq("user_id", userId);
  if (error) backWithError(dbErrorMessage(error));
  revalidatePath("/painel/equipe");
}

export async function removeLogoAction(): Promise<void> {
  const { supabase, membership } = await requireAdminContext();
  const { data: before } = await supabase.from("organizations").select("logo_path").eq("id", membership.org.id).maybeSingle();
  const { data, error } = await supabase.from("organizations").update({ logo_path: null }).eq("id", membership.org.id).select("id");
  if (error || !data?.length) redirect(`/painel/configuracoes?erro=${encodeURIComponent("Não foi possível remover o logotipo.")}`);
  const old = (before as { logo_path: string | null } | null)?.logo_path;
  if (old) await supabase.storage.from("media").remove([old]);
  revalidatePath("/painel/configuracoes");
  revalidatePath("/v/[slug]", "page");
  redirect("/painel/configuracoes");
}
