import type { MetadataRoute } from "next";
import { SITE_URL, hasSupabaseEnv } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!hasSupabaseEnv()) return [];
  const { data } = await createPublicClient().rpc("public_vehicle_slugs");
  return ((data ?? []) as { slug: string; updated_at: string }[]).map((r) => ({
    url: `${SITE_URL}/v/${r.slug}`,
    lastModified: new Date(r.updated_at),
  }));
}
