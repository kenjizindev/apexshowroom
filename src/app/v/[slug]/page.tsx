import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { VehicleShowroom } from "@/components/showroom/VehicleShowroom";
import { createPublicClient } from "@/lib/supabase/public";
import { fetchPublicVehicle, fullTitle, jsonLd, metaDescription, pageUrl } from "@/lib/showroom";
import { mediaUrl } from "@/lib/vehicles";

// Página guardada em cache e renovada a cada minuto; quando a loja edita ou publica, o painel renova na hora.
export const revalidate = 60;

const load = cache(async (slug: string) => fetchPublicVehicle(createPublicClient(), slug));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const v = await load(slug);
  if (!v) return { title: { absolute: "Veículo não encontrado" }, robots: { index: false } };
  const title = `${fullTitle(v)} | ${v.store.name}`;
  const description = metaDescription(v);
  const cover = v.images.find((i) => i.cover) ?? v.images[0];
  return {
    // absolute: na página pública o título é do veículo e da loja, sem o nome da plataforma no fim.
    title: { absolute: title },
    description,
    alternates: { canonical: pageUrl(v.slug) },
    openGraph: { type: "website", title, description, url: pageUrl(v.slug), siteName: v.store.name, locale: "pt_BR", images: cover ? [{ url: mediaUrl(cover.path) }] : undefined },
    twitter: { card: "summary_large_image", title, description, images: cover ? [mediaUrl(cover.path)] : undefined },
  };
}

export default async function VeiculoPublicoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const v = await load(slug);
  if (!v) notFound();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(v) }} />
      <VehicleShowroom v={v} />
    </>
  );
}
