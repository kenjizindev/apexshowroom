"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { dbErrorMessage } from "@/lib/actions";
import { requireAdminContext } from "@/lib/auth/context";

/** Apaga um contato (direito de exclusão do cliente, LGPD). Só administrador. */
export async function deleteLeadAction(id: string): Promise<void> {
  const { supabase } = await requireAdminContext();
  const { data, error } = await supabase.from("leads").delete().eq("id", id).select("id");
  if (error) redirect(`/painel/contatos?erro=${encodeURIComponent(dbErrorMessage(error))}`);
  if (!data?.length) redirect(`/painel/contatos?erro=${encodeURIComponent("Contato não encontrado ou sem permissão.")}`);
  revalidatePath("/painel/contatos");
  redirect("/painel/contatos?ok=excluido");
}
