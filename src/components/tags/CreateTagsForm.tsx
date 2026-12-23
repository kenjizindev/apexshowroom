"use client";

import { useActionState } from "react";
import { createTagsAction } from "@/app/painel/etiquetas/actions";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-parts";
import { idle } from "@/lib/action-state";

export function CreateTagsForm() {
  const [state, action] = useActionState(createTagsAction, idle);
  const v = state.values ?? { label: "", quantity: "1" };
  return (
    <form key={state.status === "success" ? "ok" : "form"} action={action} noValidate className="flex flex-col gap-4">
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-[1fr_9rem_12rem] sm:items-end">
        <Field label="Nome (opcional)" name="label" defaultValue={v.label} error={state.fieldErrors?.label} placeholder="Ex.: Vitrine 1" hint="Com mais de uma, ganham número no fim." />
        <Field label="Quantidade" name="quantity" inputMode="numeric" defaultValue={v.quantity} error={state.fieldErrors?.quantity} />
        <SubmitButton pending="Criando…">Gerar etiquetas</SubmitButton>
      </div>
    </form>
  );
}
