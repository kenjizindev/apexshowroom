"use client";

import { useActionState } from "react";
import { createInvitationAction } from "../actions";
import { Field, FormMessage, SubmitButton, inputClass } from "@/components/auth/form-parts";
import { CopyButton } from "@/components/ui/CopyButton";
import { idle } from "@/lib/action-state";

export function InviteForm() {
  const [state, action] = useActionState(createInvitationAction, idle);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormMessage state={state} />
      {state.status === "success" && state.data?.link ? (
        <div className="flex items-center gap-2">
          <input readOnly value={state.data.link} aria-label="Link do convite" className={`${inputClass} text-[0.8125rem] text-muted`} onFocus={(e) => e.currentTarget.select()} />
          <CopyButton text={state.data.link} />
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
        <Field label="E-mail do funcionário" name="email" type="email" autoComplete="off" defaultValue={state.status === "error" ? state.values?.email : ""} error={state.fieldErrors?.email} required />
        <div>
          <label htmlFor="invite-role" className="mb-1.5 block text-muted">Papel</label>
          <select id="invite-role" name="role" defaultValue="staff" className={inputClass}>
            <option value="staff">Funcionário</option>
            <option value="admin">Administrador</option>
          </select>
        </div>
      </div>
      <div className="sm:max-w-[14rem]">
        <SubmitButton pending="Criando…">Criar convite</SubmitButton>
      </div>
    </form>
  );
}
