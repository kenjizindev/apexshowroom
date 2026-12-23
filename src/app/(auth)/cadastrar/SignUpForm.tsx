"use client";

import { useActionState } from "react";
import { signUpAction } from "../actions";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-parts";
import { idle } from "@/lib/action-state";

export function SignUpForm() {
  const [state, action] = useActionState(signUpAction, idle);
  if (state.status === "success") return <FormMessage state={state} />;
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <Field label="Nome da loja" name="storeName" autoComplete="organization" defaultValue={state.values?.storeName} error={state.fieldErrors?.storeName} required />
      <Field label="Seu nome" name="fullName" autoComplete="name" defaultValue={state.values?.fullName} error={state.fieldErrors?.fullName} required />
      <Field label="E-mail" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} error={state.fieldErrors?.email} required />
      <Field label="Senha" name="password" type="password" autoComplete="new-password" hint="Pelo menos 8 caracteres." error={state.fieldErrors?.password} required />
      <SubmitButton pending="Criando a conta…">Criar conta</SubmitButton>
    </form>
  );
}
