import { createHmac } from "node:crypto";

/** Robôs de busca, de monitoramento e de prévia de link: não são clientes. */
const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|curl|wget|python-requests|headless|lighthouse|pingdom|uptime|monitor/i;
export const isBot = (ua: string | null) => !ua || BOT_RE.test(ua);

/**
 * Identificador anônimo do visitante: HMAC de (dia + IP + navegador) cortado em 16 caracteres.
 * O IP NUNCA é guardado e o identificador muda todo dia, então não dá para acompanhar uma pessoa de um dia para o outro.
 * TRACKING_SECRET é obrigatório; uma chave pública nunca pode servir como segredo HMAC.
 */
export function visitorHash(h: Headers): string {
  // Netlify supplies this connection IP itself; never trust client-controlled X-Forwarded-For in production.
  const netlifyIp = h.get("x-nf-client-connection-ip")?.trim();
  const ip = process.env.NODE_ENV === "production"
    ? (netlifyIp && netlifyIp.length <= 64 ? netlifyIp : "sem-ip")
    : ((h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "localhost");
  const day = new Date().toISOString().slice(0, 10);
  const secret = process.env.TRACKING_SECRET;
  if (!secret || secret.length < 32) throw new Error("TRACKING_SECRET ausente ou curto demais.");
  return createHmac("sha256", secret).update(`${day}|${ip}`).digest("hex").slice(0, 16);
}
