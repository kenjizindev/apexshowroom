import { createHmac } from "node:crypto";
import { SUPABASE_KEY } from "@/lib/env";

/** Robôs de busca, de monitoramento e de prévia de link: não são clientes. */
const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|curl|wget|python-requests|headless|lighthouse|pingdom|uptime|monitor/i;
export const isBot = (ua: string | null) => !ua || BOT_RE.test(ua);

/**
 * Identificador anônimo do visitante: HMAC de (dia + IP + navegador) cortado em 16 caracteres.
 * O IP NUNCA é guardado e o identificador muda todo dia, então não dá para acompanhar uma pessoa de um dia para o outro.
 * Defina TRACKING_SECRET (texto longo e aleatório) em produção; sem ele, usa a chave pública do Supabase como segredo.
 */
export function visitorHash(h: Headers): string {
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "sem-ip";
  const ua = h.get("user-agent") ?? "";
  const day = new Date().toISOString().slice(0, 10);
  const secret = process.env.TRACKING_SECRET || SUPABASE_KEY;
  return createHmac("sha256", secret).update(`${day}|${ip}|${ua}`).digest("hex").slice(0, 16);
}
