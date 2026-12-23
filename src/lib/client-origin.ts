/** Origem do acesso (NFC, QR ou link direto) guardada só durante a visita, no próprio navegador. */
export type Via = "nfc" | "qr" | "direct";

export function readVia(): { via: Via; t: string | null } {
  try {
    const via = sessionStorage.getItem("apex_via");
    return { via: via === "nfc" || via === "qr" ? via : "direct", t: sessionStorage.getItem("apex_tag") };
  } catch {
    return { via: "direct", t: null };
  }
}

export function sendTrack(slug: string, event: "view" | "whatsapp_click") {
  if (typeof navigator === "undefined" || navigator.webdriver) return;
  const { via, t } = readVia();
  const body = new Blob([JSON.stringify({ slug, event, via, t })], { type: "application/json" });
  try {
    if (!navigator.sendBeacon("/api/track", body)) void fetch("/api/track", { method: "POST", body, keepalive: true });
  } catch {
    /* métrica nunca pode atrapalhar a página */
  }
}
