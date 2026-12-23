"use client";

import { useActionState } from "react";
import { inviteSignUpAction } from "../../actions";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-parts";
import { idle } from "@/lib/action-state";

export function InviteSignUpForm({ token, email }: { token: string; email: string }) {
  const [state, action] = useActionState(inviteSignUpAction.bind(null, token), idle);
  if (state.status === "success") return <FormMessage state={state} />;
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <Field label="E-mail do convite" name="email" type="email" value={email} readOnly aria-readonly="true" className="text-muted" />
      <Field label="Seu nome" name="fullName" autoComplete="name" defaultValue={state.values?.fullName} error={state.fieldErrors?.fullName} required />
      <Field label="Crie uma senha" name="password" type="password" autoComplete="new-password" hint="Pelo menos 8 caracteres." error={state.fieldErrors?.password} required />
      <SubmitButton pending="Criando a conta…">Criar conta e entrar na equipe</SubmitButton>
    </form>
  );
}
