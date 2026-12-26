"use server";

import { headers } from "next/headers";
import { z } from "zod";
import type { ActionState } from "@/lib/action-state";
import { createAdminClient } from "@/lib/supabase/admin";
import { isBot, visitorHash } from "@/lib/tracking";

const schema = z.object({
  type: z.enum(["info", "visit", "test_drive"]),
  name: z.string().trim().min(2, "Digite seu nome.").max(100, "Nome longo demais."),
  phone: z.string().trim().min(8, "Digite seu telefone com DDD."),
  date: z.string().optional().default(""),
  period: z.enum(["morning", "afternoon", ""]).optional().default(""),
  origin: z.enum(["nfc", "qr", "direct"]).catch("direct"),
  consent: z.string().optional(),
  website: z.string().optional().default(""),
});

const MESSAGES: Record<string, string> = {
  consent_required: "Marque a autorização para a loja entrar em contato.",
  invalid_name: "Digite seu nome completo.",
  invalid_phone: "Telefone inválido. Use DDD + número, por exemplo (11) 98888-7777.",
  invalid_date: "Escolha uma data a partir de hoje, em até 90 dias.",
  invalid_period: "Escolha manhã ou tarde.",
  unavailable: "Este veículo não está mais disponível para contato. Fale com a loja pelo WhatsApp.",
  rate_limited: "Você já enviou vários pedidos. Aguarde um pouco ou fale com a loja pelo WhatsApp.",
};

const SUCCESS: Record<string, string> = {
  info: "Pedido enviado. A loja vai responder pelo telefone que você informou.",
  visit: "Visita solicitada. A loja vai confirmar o horário pelo telefone que você informou.",
  test_drive: "Test drive solicitado. A loja vai confirmar o horário pelo telefone que você informou.",
};

/** Contato do visitante (sem login). Quem valida e grava de verdade é a função `submit_lead` do banco. */
export async function submitLeadAction(slug: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const h = await headers();
  const raw = Object.fromEntries(formData);
  const values: Record<string, string> = {};
  for (const k of ["name", "phone", "date", "period"]) values[k] = typeof raw[k] === "string" ? (raw[k] as string) : "";

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { status: "error", message: "Confira os campos destacados.", fieldErrors, values };
  }
  const d = parsed.data;

  // Campo-isca invisível: pessoas não preenchem; robôs sim. Finge sucesso e não grava nada.
  if (d.website !== "" || isBot(h.get("user-agent"))) return { status: "success", message: SUCCESS[d.type] };

  let result: { data: unknown; error: unknown };
  try {
    result = await createAdminClient().rpc("submit_lead", {
    p_slug: slug,
    p_type: d.type,
    p_name: d.name,
    p_phone: d.phone,
    p_date: d.type === "info" || d.date === "" ? null : d.date,
    p_period: d.type === "info" || d.period === "" ? null : d.period,
    p_origin: d.origin,
    p_consent: d.consent === "on",
      p_visitor: visitorHash(h),
    });
  } catch {
    return { status: "error", message: "O recebimento de contatos está temporariamente indisponível. Tente novamente em instantes.", values };
  }
  const { data, error } = result;
  if (error) return { status: "error", message: "Não foi possível enviar agora. Tente de novo em instantes ou fale com a loja pelo WhatsApp.", values };
  if (data !== "ok") return { status: "error", message: MESSAGES[String(data)] ?? "Não foi possível enviar. Tente de novo.", values };
  return { status: "success", message: SUCCESS[d.type] };
}
