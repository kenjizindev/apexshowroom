import { SITE_URL } from "@/lib/env";
import { formatKm, formatPrice, mediaUrl, numToBr, vehicleTitle, type VehicleStatus } from "@/lib/vehicles";

/** O que a página pública recebe do banco (já sem campos escondidos e sem dados internos). */
export interface PublicVehicle {
  preview: boolean;
  slug: string;
  status: VehicleStatus;
  brand: string;
  model: string;
  version: string | null;
  model_year: number;
  manufacture_year: number | null;
  mileage_km: number | null;
  color: string | null;
  fuel: string | null;
  transmission: string | null;
  category: string | null;
  engine: string | null;
  power_hp: number | null;
  torque_kgfm: number | null;
  acceleration_0_100: number | null;
  drivetrain: string | null;
  cylinders: number | null;
  displacement_cc: number | null;
  price: number | null;
  other_details: string | null;
  description: string | null;
  highlights: string[];
  accent_color: string;
  updated_at: string;
  images: { path: string; cover: boolean }[];
  frames_360?: string[];
  models_3d?: { exterior: string | null; interior: string | null } | null;
  store: {
    name: string;
    logo_path: string | null;
    phone: string | null;
    whatsapp: string | null;
    address: string | null;
    instagram: string | null;
    description: string | null;
  };
}

type Rpc = { rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }> };

export async function fetchPublicVehicle(client: Rpc, slug: string): Promise<PublicVehicle | null> {
  const { data, error } = await client.rpc("get_public_vehicle", { p_slug: slug });
  if (error) throw new Error("get_public_vehicle falhou");
  return (data as PublicVehicle | null) ?? null;
}

export const pageUrl = (slug: string) => `${SITE_URL}/v/${slug}`;
export const fullTitle = (v: PublicVehicle) => `${vehicleTitle(v)} ${v.model_year}`;

const present = <T,>(x: T | null | undefined): x is T => x !== null && x !== undefined && x !== ("" as unknown as T);

/** Ficha técnica: só entra o que a loja informou e não escondeu. */
export function specRows(v: PublicVehicle): { label: string; value: string }[] {
  const rows: { label: string; value: string | null }[] = [
    { label: "Ano", value: v.manufacture_year && v.manufacture_year !== v.model_year ? `${v.manufacture_year}/${v.model_year}` : String(v.model_year) },
    { label: "Quilometragem", value: present(v.mileage_km) ? formatKm(v.mileage_km) : null },
    { label: "Cor", value: v.color },
    { label: "Combustível", value: v.fuel },
    { label: "Câmbio", value: v.transmission },
    { label: "Categoria", value: v.category },
    { label: "Motorização", value: v.engine },
    { label: "Potência", value: present(v.power_hp) ? `${v.power_hp} cv` : null },
    { label: "Torque", value: present(v.torque_kgfm) ? `${numToBr(v.torque_kgfm)} kgfm` : null },
    { label: "0 a 100 km/h", value: present(v.acceleration_0_100) ? `${numToBr(v.acceleration_0_100)} s` : null },
    { label: "Tração", value: v.drivetrain },
    { label: "Cilindros", value: present(v.cylinders) ? String(v.cylinders) : null },
    { label: "Cilindrada", value: present(v.displacement_cc) ? `${new Intl.NumberFormat("pt-BR").format(v.displacement_cc)} cc` : null },
  ];
  return rows.filter((r): r is { label: string; value: string } => present(r.value));
}

/** Até 4 números grandes no topo, escolhidos entre o que existe. */
export function keyStats(v: PublicVehicle): { label: string; value: string }[] {
  const all = [
    { label: "Ano", value: String(v.model_year) },
    present(v.mileage_km) ? { label: "Quilometragem", value: formatKm(v.mileage_km) } : null,
    present(v.power_hp) ? { label: "Potência", value: `${v.power_hp} cv` } : null,
    present(v.acceleration_0_100) ? { label: "0 a 100 km/h", value: `${numToBr(v.acceleration_0_100)} s` } : null,
    present(v.torque_kgfm) ? { label: "Torque", value: `${numToBr(v.torque_kgfm)} kgfm` } : null,
    present(v.displacement_cc) ? { label: "Cilindrada", value: `${new Intl.NumberFormat("pt-BR").format(v.displacement_cc)} cc` } : null,
  ];
  return all.filter((x): x is { label: string; value: string } => x !== null).slice(0, 4);
}

/** Link do WhatsApp com a mensagem pronta (sem preço, que pode estar oculto). */
export function buildWhatsAppUrl(whatsapp: string, text: string) {
  return `https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

export const whatsappMessage = (v: PublicVehicle) =>
  `Olá! Vi o ${fullTitle(v)} na ${v.store.name} e gostaria de mais informações.\n${pageUrl(v.slug)}`;

export const metaDescription = (v: PublicVehicle) => {
  const base = v.description?.replace(/\s+/g, " ").trim();
  if (base) return base.length > 155 ? `${base.slice(0, 152)}…` : base;
  const bits = [fullTitle(v), v.mileage_km !== null ? formatKm(v.mileage_km) : null, v.price !== null ? formatPrice(v.price) : null].filter(Boolean);
  return `${bits.join(", ")}. ${v.store.name}.`;
};

/** Dados estruturados (schema.org) para os buscadores. */
export function jsonLd(v: PublicVehicle) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Car",
    name: fullTitle(v),
    brand: { "@type": "Brand", name: v.brand },
    model: v.model,
    vehicleModelDate: String(v.model_year),
    url: pageUrl(v.slug),
    image: v.images.map((i) => mediaUrl(i.path)),
  };
  if (v.description) data.description = v.description;
  if (v.mileage_km !== null) data.mileageFromOdometer = { "@type": "QuantitativeValue", value: v.mileage_km, unitCode: "KMT" };
  if (v.price !== null && v.status !== "sold") {
    data.offers = {
      "@type": "Offer",
      price: v.price,
      priceCurrency: "BRL",
      availability: v.status === "reserved" ? "https://schema.org/LimitedAvailability" : "https://schema.org/InStock",
      seller: { "@type": "AutoDealer", name: v.store.name },
    };
  }
  // "<" escapado para o JSON nunca fechar a tag <script> por engano.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
