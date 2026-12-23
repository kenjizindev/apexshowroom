"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction } from "../actions";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-parts";
import { idle } from "@/lib/action-state";

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action] = useActionState(signInAction, idle);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {notice && state.status === "idle" ? <p role="alert" className="rounded-xl bg-surface px-4 py-3 text-[0.875rem] text-negative">{notice}</p> : null}
      <FormMessage state={state} />
      <Field label="E-mail" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} error={state.fieldErrors?.email} required />
      <Field label="Senha" name="password" type="password" autoComplete="current-password" error={state.fieldErrors?.password} required />
      <SubmitButton pending="Entrando…">Entrar</SubmitButton>
      <Link href="/recuperar-senha" className="text-[0.875rem] text-muted transition-colors duration-150 hover:text-white">
        Esqueci minha senha
      </Link>
    </form>
  );
}
