"use client";

import { sendTrack } from "@/lib/client-origin";

/** Link do WhatsApp que também conta o clique (só na página pública; na pré-visualização não conta). */
export function WhatsAppLink({
  href,
  slug,
  track,
  className,
  children,
}: {
  href: string;
  slug: string;
  track: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} onClick={() => track && sendTrack(slug, "whatsapp_click")}>
      {children}
    </a>
  );
}
