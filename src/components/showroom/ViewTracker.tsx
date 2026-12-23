"use client";

import { useEffect } from "react";
import { sendTrack } from "@/lib/client-origin";

/**
 * Avisa que a página abriu DE VERDADE (depois de carregar no navegador). Também lê a origem (?via=nfc|qr) que o
 * endereço da etiqueta acrescenta, guarda só nesta visita e limpa o endereço para que links compartilhados saiam limpos.
 */
export function ViewTracker({ slug }: { slug: string }) {
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      const via = url.searchParams.get("via");
      const t = url.searchParams.get("t");
      if (via === "nfc" || via === "qr") {
        sessionStorage.setItem("apex_via", via);
        if (t) sessionStorage.setItem("apex_tag", t);
      }
      if (url.searchParams.has("via") || url.searchParams.has("t")) {
        url.searchParams.delete("via");
        url.searchParams.delete("t");
        window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
      }
      if (sessionStorage.getItem(`apex_view_${slug}`)) return;
      sessionStorage.setItem(`apex_view_${slug}`, "1");
    } catch {
      /* sem sessionStorage: segue e conta; o banco evita duplicar */
    }
    sendTrack(slug, "view");
  }, [slug]);
  return null;
}
