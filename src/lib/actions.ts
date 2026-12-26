import { headers } from "next/headers";
import { z } from "zod";

import { type ActionState } from "./action-state";

export type { ActionState };

export const fail = (message: string, values?: Record<string, string>): ActionState => ({ status: "error", message, values });

/** Valida o FormData com zod e devolve erros por campo em português. */
export function parseForm<T extends z.ZodType>(schema: T, formData: FormData, keep: string[] = []) {
  const raw = Object.fromEntries(formData);
  const values: Record<string, string> = {};
  for (const k of keep) values[k] = typeof raw[k] === "string" ? (raw[k] as string) : "";
  const parsed = schema.safeParse(raw);
  if (parsed.success) return { ok: true as const, data: parsed.data as z.infer<T>, values };
  const fieldErrors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return { ok: false as const, state: { status: "error", message: "Confira os campos destacados.", fieldErrors, values } satisfies ActionState };
}

/** Endereço público do sistema (para links de e-mail e de convite). */
export async function siteOrigin() {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (fromEnv) {
    const parsed = new URL(fromEnv);
    if (parsed.username || parsed.password || parsed.pathname !== "/" || parsed.search || parsed.hash || (process.env.NODE_ENV === "production" && parsed.protocol !== "https:")) {
      throw new Error("NEXT_PUBLIC_SITE_URL deve ser uma origem HTTPS válida em produção.");
    }
    return parsed.origin;
  }
  if (process.env.NODE_ENV === "production") throw new Error("NEXT_PUBLIC_SITE_URL precisa estar configurada em produção.");
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  if (!/^(localhost(?::\d+)?|127\.0\.0\.1(?::\d+)?)$/.test(host)) throw new Error("Defina NEXT_PUBLIC_SITE_URL para este ambiente.");
  return `http://${host}`;
}

/** Só aceita destinos internos (impede redirecionamento aberto para outro site). */
export function safeNext(next: unknown, fallback = "/painel") {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}

/** Erros do Supabase Auth em português, sem vazar mensagens internas. */
export function authErrorMessage(error: { code?: string; message?: string; status?: number }) {
  switch (error.code) {
    case "invalid_credentials":
      return "E-mail ou senha incorretos.";
    case "email_not_confirmed":
      return "Confirme seu e-mail antes de entrar. Procure o link na sua caixa de entrada.";
    case "user_already_exists":
    case "email_exists":
      return "Já existe uma conta com este e-mail. Tente entrar ou recuperar a senha.";
    case "weak_password":
      return "Essa senha é fraca demais. Use pelo menos 8 caracteres, misturando letras e números.";
    case "same_password":
      return "A nova senha precisa ser diferente da atual.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
    case "over_sms_send_rate_limit":
      return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.";
    case "signup_disabled":
      return "O cadastro está desativado neste momento.";
    default:
      return "Não foi possível concluir. Tente novamente em instantes.";
  }
}

/** Erros de regra de negócio do banco (lançados pelas funções SQL) em português. */
export function dbErrorMessage(error: { code?: string; message?: string }) {
  const m = error.message ?? "";
  if (m.includes("vehicle_limit_reached")) return "Você atingiu o limite de veículos do seu plano.";
  if (m.includes("user_limit_reached")) return "Você atingiu o limite de usuários do seu plano.";
  if (m.includes("last_admin")) return "A loja precisa manter pelo menos um administrador.";
  if (m.includes("invitation_email_mismatch")) return "Este convite foi enviado para outro e-mail. Entre com o e-mail convidado.";
  if (m.includes("invitation_invalid")) return "Convite inválido, expirado ou já utilizado. Peça um novo ao administrador.";
  if (m.includes("already_member")) return "Esta conta já pertence a uma loja.";
  if (m.includes("publish_requires_image")) return "Para publicar, o veículo precisa de pelo menos uma foto.";
  if (m.includes("tag_limit_reached")) return "Você atingiu o limite de 200 etiquetas.";
  if (m.includes("vehicle_not_published")) return "Só é possível vincular a etiqueta a um veículo publicado.";
  if (error.code === "42501") return "Você não tem permissão para esta ação.";
  if (error.code === "23505") return "Já existe um registro com esses dados.";
  return "Não foi possível concluir. Tente novamente em instantes.";
}
