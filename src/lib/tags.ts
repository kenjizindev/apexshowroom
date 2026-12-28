import { SITE_URL } from "@/lib/env";

export interface TagRow {
  id: string;
  token: string;
  label: string | null;
  vehicle_id: string | null;
  linked_at: string | null;
  created_at: string;
}

export const TOKEN_RE = /^[0-9a-f]{16}$/;

/**
 * Endereço curto da etiqueta. É estável: não muda quando a etiqueta troca de carro.
 * `via` marca como a pessoa chegou: "nfc" (gravado no chip) ou "qr" (impresso no QR Code). Sem `via` é link direto.
 */
export const tagUrl = (token: string, via?: "nfc" | "qr") => `${SITE_URL}/t/${token}${via ? `?via=${via}` : ""}`;

export const tagName = (t: { label: string | null }) => t.label?.trim() || "Etiqueta sem nome";

/** Endereços de teste: gravar uma etiqueta física com eles seria um erro (a URL fica gravada no chip). */
export function isProvisionalSite(url: string = SITE_URL) {
  try {
    const host = new URL(url).hostname;
    return host === "localhost" || host === "127.0.0.1" || host.endsWith(".local") || host.endsWith(".vercel.app") || host.endsWith(".netlify.app") || host.endsWith(".ngrok-free.app");
  } catch {
    return true;
  }
}

/** Caminhos internos aceitos como destino depois de uma ação (impede redirecionamento para outro site). */
export function safeReturn(path: string, fallback = "/painel/etiquetas") {
  return /^\/(painel|previa)\/[A-Za-z0-9/_-]*$/.test(path) || path === "/painel/etiquetas" ? path : fallback;
}
