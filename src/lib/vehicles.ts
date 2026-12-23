import { SUPABASE_URL } from "@/lib/env";

export type VehicleStatus = "available" | "reserved" | "sold";

export const STATUS_LABEL: Record<VehicleStatus, string> = {
  available: "Disponível",
  reserved: "Reservado",
  sold: "Vendido",
};

export interface ImageRow {
  id: string;
  storage_path: string;
  position: number;
  is_cover: boolean;
}

export interface VehicleRow {
  id: string;
  slug: string;
  status: VehicleStatus;
  is_published: boolean;
  brand: string;
  model: string;
  version: string | null;
  manufacture_year: number | null;
  model_year: number;
  mileage_km: number | null;
  color: string | null;
  fuel: string | null;
  transmission: string | null;
  category: string | null;
  price: number | null;
  show_price: boolean;
  engine: string | null;
  power_hp: number | null;
  torque_kgfm: number | null;
  acceleration_0_100: number | null;
  drivetrain: string | null;
  cylinders: number | null;
  displacement_cc: number | null;
  other_details: string | null;
  description: string | null;
  highlights: string[];
  internal_notes: string | null;
  hidden_fields: string[];
  accent_color: string | null;
  created_at: string;
}

export const VEHICLE_COLUMNS =
  "id, slug, status, is_published, brand, model, version, manufacture_year, model_year, mileage_km, color, fuel, transmission, category, price, show_price, engine, power_hp, torque_kgfm, acceleration_0_100, drivetrain, cylinders, displacement_cc, other_details, description, highlights, internal_notes, hidden_fields, accent_color, created_at";

export const MEDIA_BUCKET = "media";
export const MAX_IMAGES = 20;

/** Endereço público de uma foto (o bucket é público para leitura; os nomes dos arquivos são aleatórios). */
export const mediaUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/${path}`;

export const vehicleTitle = (v: { brand: string; model: string; version?: string | null }) =>
  [v.brand, v.model, v.version].filter(Boolean).join(" ");

/** Campos que a loja pode esconder na página pública. */
export const HIDEABLE_FIELDS = [
  { key: "manufacture_year", label: "Ano de fabricação" },
  { key: "mileage_km", label: "Quilometragem" },
  { key: "color", label: "Cor" },
  { key: "fuel", label: "Combustível" },
  { key: "transmission", label: "Câmbio" },
  { key: "category", label: "Categoria" },
  { key: "engine", label: "Motorização" },
  { key: "power_hp", label: "Potência" },
  { key: "torque_kgfm", label: "Torque" },
  { key: "acceleration_0_100", label: "0 a 100 km/h" },
  { key: "drivetrain", label: "Tração" },
  { key: "cylinders", label: "Cilindros" },
  { key: "displacement_cc", label: "Cilindrada" },
] as const;

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
export const formatPrice = (n: number) => brl.format(n);
export const formatKm = (n: number) => `${new Intl.NumberFormat("pt-BR").format(n)} km`;

/** Número no formato digitado no Brasil: 489.900,50 / 3,8 / 450. */
export function parseBrNumber(raw: string): number | null {
  const v = raw.trim().replace(/\s|R\$/g, "");
  if (v === "") return null;
  let norm: string;
  if (v.includes(",")) norm = v.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(v)) norm = v.replace(/\./g, "");
  else norm = v;
  const n = Number(norm);
  return Number.isFinite(n) ? n : Number.NaN;
}

export const numToBr = (n: number | null | undefined, decimals = 0) =>
  n === null || n === undefined
    ? ""
    : n.toLocaleString("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: Math.max(decimals, 2), useGrouping: decimals > 0 });

export const BRAND_SUGGESTIONS = [
  "Porsche", "Ferrari", "Lamborghini", "Mercedes-Benz", "BMW", "Audi", "Maserati", "Aston Martin", "McLaren",
  "Bentley", "Rolls-Royce", "Land Rover", "Jaguar", "Lotus", "Alfa Romeo", "Chevrolet", "Ford", "Dodge", "Toyota", "Volkswagen",
];
export const FUEL_SUGGESTIONS = ["Gasolina", "Etanol", "Flex", "Diesel", "Híbrido", "Elétrico"];
export const TRANSMISSION_SUGGESTIONS = ["Automático", "Manual", "Automatizado", "CVT", "Dupla embreagem"];
export const CATEGORY_SUGGESTIONS = ["Esportivo", "Cupê", "Conversível", "SUV", "Sedã", "Hatch", "Picape", "Clássico", "Supercarro"];
export const DRIVETRAIN_SUGGESTIONS = ["Traseira", "Dianteira", "Integral"];

/** Valores iniciais do formulário a partir de um veículo salvo. */
export function vehicleToForm(v: VehicleRow): Record<string, string> {
  const s = (n: number | null) => (n === null ? "" : String(n));
  return {
    brand: v.brand, model: v.model, version: v.version ?? "",
    manufactureYear: s(v.manufacture_year), modelYear: String(v.model_year), mileageKm: s(v.mileage_km),
    color: v.color ?? "", fuel: v.fuel ?? "", transmission: v.transmission ?? "", category: v.category ?? "",
    price: v.price === null ? "" : numToBr(v.price, 2), showPrice: v.show_price ? "on" : "",
    engine: v.engine ?? "", powerHp: s(v.power_hp), torqueKgfm: numToBr(v.torque_kgfm), acceleration: numToBr(v.acceleration_0_100),
    drivetrain: v.drivetrain ?? "", cylinders: s(v.cylinders), displacementCc: s(v.displacement_cc),
    otherDetails: v.other_details ?? "", description: v.description ?? "", highlights: v.highlights.join("\n"),
    internalNotes: v.internal_notes ?? "", hidden: v.hidden_fields.join(","),
  };
}

export const EMPTY_FORM: Record<string, string> = { showPrice: "on", hidden: "" };
