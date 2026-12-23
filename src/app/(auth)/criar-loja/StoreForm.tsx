"use client";

import { useActionState } from "react";
import { createStoreAction } from "../actions";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-parts";
import { idle } from "@/lib/action-state";

export function StoreForm({ defaultName }: { defaultName: string }) {
  const [state, action] = useActionState(createStoreAction, idle);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      <Field label="Nome da loja" name="storeName" defaultValue={state.values?.storeName} error={state.fieldErrors?.storeName} required />
      <Field label="Seu nome" name="fullName" defaultValue={state.values?.fullName ?? defaultName} error={state.fieldErrors?.fullName} />
      <SubmitButton pending="Criando…">Criar loja</SubmitButton>
    </form>
  );
}
