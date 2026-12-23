import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/v/", "/privacidade"], disallow: ["/painel", "/previa", "/t/", "/api", "/auth", "/convite", "/entrar", "/cadastrar", "/demo"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
