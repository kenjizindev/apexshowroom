"use client";

import Link from "next/link";
import { useActionState, useEffect, useId, useState } from "react";
import { submitLeadAction } from "@/app/v/[slug]/actions";
import { idle } from "@/lib/action-state";
import { readVia } from "@/lib/client-origin";

const field = "h-12 w-full rounded-xl bg-[#161616] px-4 text-[1.0625rem] text-[#efefed] placeholder:text-[#77777a]";
const label = "mb-1.5 block text-[0.875rem] text-[#9d9d9a]";

function Form({ slug, store, mode, disabled }: { slug: string; store: string; mode: "info" | "visit"; disabled: boolean }) {
  const [state, action, pending] = useActionState(submitLeadAction.bind(null, slug), idle);
  const [origin, setOrigin] = useState("direct");
  const id = useId();
  useEffect(() => setOrigin(readVia().via), []);
  const e = state.fieldErrors ?? {};
  const v = state.values ?? {};

  if (state.status === "success") {
    return (
      <p role="status" className="rounded-xl bg-[#161616] px-5 py-4 text-[1.0625rem] leading-[1.5] text-[#efefed]">
        {state.message}
      </p>
    );
  }
  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="origin" value={origin} />
      {/* Campo-isca: fica fora da tela e fora da navegação por teclado. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor={`${id}-w`}>Não preencha</label>
        <input id={`${id}-w`} name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {state.status === "error" && state.message ? (
        <p role="alert" className="rounded-xl bg-[#161616] px-4 py-3 text-[0.9375rem] text-[#e5566f]">
          {state.message}
        </p>
      ) : null}

      {mode === "visit" ? (
        <fieldset className="flex gap-2">
          <legend className="sr-only">Tipo de visita</legend>
          {[
            ["visit", "Visita à loja"],
            ["test_drive", "Test drive"],
          ].map(([val, text]) => (
            <label key={val} className="cursor-pointer">
              <input type="radio" name="type" value={val} defaultChecked={val === "visit"} className="peer sr-only" />
              <span className="inline-flex h-10 items-center rounded-full border border-[#3a3a3a] px-4 text-[0.9375rem] text-[#9d9d9a] peer-checked:border-white peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-white">
                {text}
              </span>
            </label>
          ))}
        </fieldset>
      ) : (
        <input type="hidden" name="type" value="info" />
      )}

      <div>
        <label htmlFor={`${id}-n`} className={label}>Seu nome</label>
        <input id={`${id}-n`} name="name" autoComplete="name" defaultValue={v.name} aria-invalid={e.name ? true : undefined} className={field} />
        {e.name ? <p className="mt-1.5 text-[0.875rem] text-[#e5566f]">{e.name}</p> : null}
      </div>
      <div>
        <label htmlFor={`${id}-p`} className={label}>Telefone com DDD</label>
        <input id={`${id}-p`} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="(11) 98888-7777" defaultValue={v.phone} aria-invalid={e.phone ? true : undefined} className={field} />
        {e.phone ? <p className="mt-1.5 text-[0.875rem] text-[#e5566f]">{e.phone}</p> : null}
      </div>

      {mode === "visit" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-d`} className={label}>Data preferida</label>
            <input id={`${id}-d`} name="date" type="date" defaultValue={v.date} style={{ colorScheme: "dark" }} className={field} />
          </div>
          <div>
            <label htmlFor={`${id}-pe`} className={label}>Período</label>
            <select id={`${id}-pe`} name="period" defaultValue={v.period || "morning"} className={field}>
              <option value="morning">Manhã</option>
              <option value="afternoon">Tarde</option>
            </select>
          </div>
        </div>
      ) : null}

      <label className="flex cursor-pointer items-start gap-3 text-[0.9375rem] leading-[1.5] text-[#c9c9c6]">
        <input type="checkbox" name="consent" className="mt-1 size-4 shrink-0 accent-white" />
        <span>
          Autorizo a {store} a usar meu nome e telefone para responder a este pedido.{" "}
          <Link href="/privacidade" target="_blank" className="underline underline-offset-4">
            Como os dados são tratados
          </Link>
        </span>
      </label>
      {e.consent ? <p className="text-[0.875rem] text-[#e5566f]">{e.consent}</p> : null}

      <button
        type="submit"
        disabled={pending || disabled}
        className="inline-flex h-12 items-center justify-center rounded-full bg-white px-7 text-[0.9375rem] font-medium text-black transition-colors duration-150 hover:bg-white/85 disabled:opacity-50"
      >
        {pending ? "Enviando…" : mode === "visit" ? "Solicitar visita" : "Pedir informações"}
      </button>
      {disabled ? <p className="text-[0.875rem] text-[#9d9d9a]">Pré-visualização: o formulário só funciona na página publicada.</p> : null}
    </form>
  );
}

export function ContactSection({ slug, store, preview }: { slug: string; store: string; preview: boolean }) {
  const [tab, setTab] = useState<"info" | "visit">("info");
  return (
    <div>
      <div role="tablist" aria-label="Tipo de contato" className="mb-6 inline-flex rounded-full bg-[#161616] p-1">
        {(
          [
            ["info", "Pedir informações"],
            ["visit", "Agendar visita"],
          ] as const
        ).map(([id, text]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`h-10 rounded-full px-5 text-[0.9375rem] transition-colors duration-150 ${tab === id ? "bg-[#2a2a2a] text-white" : "text-[#9d9d9a] hover:text-white"}`}
          >
            {text}
          </button>
        ))}
      </div>
      <div className="max-w-[32rem]">
        <Form key={tab} slug={slug} store={store} mode={tab} disabled={preview} />
      </div>
    </div>
  );
}
