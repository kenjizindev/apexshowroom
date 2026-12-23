"use client";

import { useActionState, useState } from "react";
import { updateOrganizationAction } from "../actions";
import { Field, FormMessage, SubmitButton, inputClass } from "@/components/auth/form-parts";
import { idle } from "@/lib/action-state";

export interface OrgValues {
  name: string;
  phone: string;
  whatsapp: string;
  address: string;
  instagram: string;
  description: string;
  brandColor: string;
}

export function SettingsForm({ initial }: { initial: OrgValues }) {
  const [state, action] = useActionState(updateOrganizationAction, idle);
  const v = state.values ?? initial;
  const [color, setColor] = useState(initial.brandColor);

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage state={state} />
      <Field label="Nome da loja" name="name" defaultValue={v.name} error={state.fieldErrors?.name} required />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="WhatsApp" name="whatsapp" inputMode="tel" defaultValue={v.whatsapp} placeholder="(11) 99999-8888" hint="Recebe os cliques do botão de WhatsApp." error={state.fieldErrors?.whatsapp} />
        <Field label="Telefone" name="phone" inputMode="tel" defaultValue={v.phone} placeholder="(11) 3333-4444" error={state.fieldErrors?.phone} />
      </div>
      <Field label="Endereço" name="address" defaultValue={v.address} error={state.fieldErrors?.address} />
      <Field label="Instagram" name="instagram" defaultValue={v.instagram} placeholder="minhaloja" hint="Só o nome de usuário, sem o @." error={state.fieldErrors?.instagram} />
      <div>
        <label htmlFor="description" className="mb-1.5 block text-muted">Descrição da loja</label>
        <textarea id="description" name="description" rows={4} defaultValue={v.description} maxLength={1000} className={`${inputClass} h-auto py-3`} aria-describedby={state.fieldErrors?.description ? "description-err" : undefined} />
        {state.fieldErrors?.description ? <p id="description-err" className="mt-1.5 text-[0.875rem] text-negative">{state.fieldErrors.description}</p> : null}
      </div>
      <div>
        <label htmlFor="brandColor" className="mb-1.5 block text-muted">Cor de destaque das páginas</label>
        <div className="flex items-center gap-3">
          <input
            type="color"
            aria-label="Escolher a cor"
            value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : "#cdb88b"}
            onChange={(e) => setColor(e.target.value)}
            className="size-11 shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0"
          />
          <input
            id="brandColor"
            name="brandColor"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            maxLength={7}
            spellCheck={false}
            aria-invalid={state.fieldErrors?.brandColor ? true : undefined}
            className={`${inputClass} num w-40`}
          />
        </div>
        <p className="mt-1.5 text-small text-faint">A base das páginas é sempre preta; esta cor aparece só em detalhes e botões.</p>
        {state.fieldErrors?.brandColor ? <p className="mt-1.5 text-[0.875rem] text-negative">{state.fieldErrors.brandColor}</p> : null}
      </div>
      <div className="sm:max-w-[14rem]">
        <SubmitButton pending="Salvando…">Salvar alterações</SubmitButton>
      </div>
    </form>
  );
}
