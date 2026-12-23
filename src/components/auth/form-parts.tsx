"use client";

import { useId } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/action-state";

export const inputClass =
  "h-11 w-full rounded-xl bg-rule px-3.5 text-ink placeholder:text-faint disabled:opacity-60 aria-[invalid=true]:outline aria-[invalid=true]:outline-1 aria-[invalid=true]:outline-negative";

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  name: string;
  error?: string;
  hint?: string;
}

export function Field({ label, name, error, hint, className = "", ...rest }: FieldProps) {
  const id = useId();
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-muted">
        {label}
      </label>
      <input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${inputClass} ${className}`}
        {...rest}
      />
      {hint && !error ? (
        <p id={`${id}-hint`} className="mt-1.5 text-small text-faint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-[0.875rem] text-negative">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function SubmitButton({ children, pending: pendingLabel }: { children: React.ReactNode; pending: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-11 w-full items-center justify-center rounded-full bg-primary px-5 text-[0.875rem] font-medium text-primary-ink transition-colors duration-150 hover:bg-white/85 disabled:opacity-60"
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Mensagem do formulário: erro (vermelho) ou sucesso. Anunciada por leitores de tela. */
export function FormMessage({ state }: { state: ActionState }) {
  if (state.status === "idle" || !state.message) return null;
  const error = state.status === "error";
  return (
    <p
      role={error ? "alert" : "status"}
      className={`rounded-xl bg-surface px-4 py-3 text-[0.875rem] leading-[1.45] ${error ? "text-negative" : "text-ink"}`}
    >
      {state.message}
    </p>
  );
}

interface AreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  name: string;
  error?: string;
  hint?: string;
}

export function TextAreaField({ label, name, error, hint, className = "", ...rest }: AreaProps) {
  const id = useId();
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-muted">
        {label}
      </label>
      <textarea
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${inputClass} h-auto py-3 ${className}`}
        {...rest}
      />
      {hint && !error ? (
        <p id={`${id}-hint`} className="mt-1.5 text-small text-faint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-[0.875rem] text-negative">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function CheckField({ label, name, value, defaultChecked }: { label: string; name: string; value?: string; defaultChecked?: boolean }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-ink">
      <input type="checkbox" name={name} value={value ?? "on"} defaultChecked={defaultChecked} className="size-4 shrink-0 accent-[#cdb88b]" />
      <span>{label}</span>
    </label>
  );
}
