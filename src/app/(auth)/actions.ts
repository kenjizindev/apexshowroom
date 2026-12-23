"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ensureOrganizationFromMetadata } from "@/lib/auth/context";
import {
  authErrorMessage,
  dbErrorMessage,
  fail,
  parseForm,
  safeNext,
  siteOrigin,
  type ActionState,
} from "@/lib/actions";
import {
  createStoreSchema,
  forgotSchema,
  inviteSignUpSchema,
  loginSchema,
  resetSchema,
  signUpSchema,
} from "@/lib/validation";

export async function signInAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(loginSchema, formData, ["email"]);
  if (!parsed.ok) return parsed.state;
  const { email, password, next } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return fail(authErrorMessage(error), { email });

  await ensureOrganizationFromMetadata(supabase);
  redirect(safeNext(next));
}

export async function signUpAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(signUpSchema, formData, ["storeName", "fullName", "email"]);
  if (!parsed.ok) return parsed.state;
  const { storeName, fullName, email, password } = parsed.data;

  const supabase = await createClient();
  const origin = await siteOrigin();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, company_name: storeName },
      emailRedirectTo: `${origin}/auth/confirm?next=/painel`,
    },
  });
  if (error) return fail(authErrorMessage(error), parsed.values);

  // Projeto com "Confirm email" desligado: já há sessão, cria a loja e entra.
  if (data.session) {
    await ensureOrganizationFromMetadata(supabase);
    redirect("/painel");
  }
  return {
    status: "success",
    message: `Enviamos um link de confirmação para ${email}. Abra o e-mail e clique no link para ativar a conta e criar a loja.`,
  };
}

export async function forgotPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(forgotSchema, formData, ["email"]);
  if (!parsed.ok) return parsed.state;

  const supabase = await createClient();
  const origin = await siteOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/confirm?next=/redefinir-senha`,
  });
  if (error && error.code?.startsWith("over_")) return fail(authErrorMessage(error), parsed.values);

  // Resposta igual exista o e-mail ou não: não revela quem tem conta.
  return {
    status: "success",
    message: "Se existir uma conta com esse e-mail, enviamos um link para criar uma nova senha.",
  };
}

export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(resetSchema, formData);
  if (!parsed.ok) return parsed.state;

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return fail("O link expirou. Peça um novo em “Esqueci minha senha”.");

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return fail(authErrorMessage(error));
  redirect("/painel");
}

export async function createStoreAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(createStoreSchema, formData, ["storeName", "fullName"]);
  if (!parsed.ok) return parsed.state;

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/entrar");

  const { error } = await supabase.rpc("create_organization", {
    p_name: parsed.data.storeName,
    p_full_name: parsed.data.fullName ?? null,
  });
  if (error) return fail(dbErrorMessage(error), parsed.values);
  redirect("/painel");
}

export async function acceptInvitationAction(token: string): Promise<void> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/entrar?next=${encodeURIComponent(`/convite/${token}`)}`);
  const { error } = await supabase.rpc("accept_invitation", { p_token: token });
  if (error) redirect(`/convite/${encodeURIComponent(token)}?erro=${encodeURIComponent(dbErrorMessage(error))}`);
  redirect("/painel");
}

/** Cadastro de funcionário a partir do convite: o e-mail vem do convite e não pode ser trocado. */
export async function inviteSignUpAction(token: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(inviteSignUpSchema, formData, ["fullName"]);
  if (!parsed.ok) return parsed.state;

  const supabase = await createClient();
  const { data: preview } = await supabase.rpc("invitation_preview", { p_token: token });
  const invite = (preview as { email: string }[] | null)?.[0];
  if (!invite) return fail("Convite inválido, expirado ou já utilizado. Peça um novo ao administrador.");

  const origin = await siteOrigin();
  const { data, error } = await supabase.auth.signUp({
    email: invite.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(`/convite/${token}`)}`,
    },
  });
  if (error) return fail(authErrorMessage(error), parsed.values);
  if (data.session) redirect(`/convite/${encodeURIComponent(token)}`);
  return {
    status: "success",
    message: `Enviamos um link de confirmação para ${invite.email}. Depois de confirmar, você volta aqui para entrar na equipe.`,
  };
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/entrar");
}
