"use client";

import { useActionState } from "react";
import { resetPasswordAction } from "../actions";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-parts";
import { idle } from "@/lib/action-state";

export function ResetForm() {
  const [state, action] = useActionState(resetPasswordAction, idle);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <Field label="Nova senha" name="password" type="password" autoComplete="new-password" hint="Pelo menos 8 caracteres." error={state.fieldErrors?.password} required />
      <Field label="Repita a nova senha" name="confirm" type="password" autoComplete="new-password" error={state.fieldErrors?.confirm} required />
      <SubmitButton pending="Salvando…">Salvar nova senha</SubmitButton>
    </form>
  );
}
