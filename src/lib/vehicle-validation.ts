import { z } from "zod";
import type { ActionState } from "@/lib/action-state";
import { HIDEABLE_FIELDS, parseBrNumber } from "@/lib/vehicles";

const text = (label: string, max: number) =>
  z.string().trim().max(max, `${label}: máximo de ${max} caracteres.`).transform((v) => (v === "" ? null : v));

function numberField(label: string, o: { min: number; max: number; int?: boolean }) {
  return z.string().transform((raw, ctx) => {
    const n = parseBrNumber(raw);
    if (n === null) return null;
    const bad = (message: string) => {
      ctx.addIssue({ code: "custom", message });
      return z.NEVER;
    };
    if (Number.isNaN(n)) return bad(`${label}: digite apenas números.`);
    if (o.int && !Number.isInteger(n)) return bad(`${label}: use um número inteiro.`);
    if (n < o.min || n > o.max) return bad(`${label}: valor fora do permitido (${o.min} a ${o.max}).`);
    return n;
  });
}

const required = <T,>(label: string) => (v: T | null, ctx: z.RefinementCtx) => {
  if (v === null) {
    ctx.addIssue({ code: "custom", message: `${label} é obrigatório.` });
    return z.NEVER;
  }
  return v;
};

const vehicleSchema = z.object({
  brand: z.string().trim().min(1, "A marca é obrigatória.").max(60, "Marca longa demais."),
  model: z.string().trim().min(1, "O modelo é obrigatório.").max(80, "Modelo longo demais."),
  version: text("Versão", 100),
  manufactureYear: numberField("Ano de fabricação", { min: 1900, max: 2100, int: true }),
  modelYear: numberField("Ano do modelo", { min: 1900, max: 2100, int: true }).transform(required<number>("O ano do modelo")),
  mileageKm: numberField("Quilometragem", { min: 0, max: 5_000_000, int: true }),
  color: text("Cor", 40),
  fuel: text("Combustível", 40),
  transmission: text("Câmbio", 40),
  category: text("Categoria", 40),
  price: numberField("Preço", { min: 0, max: 9_999_999_999 }),
  showPrice: z.string().optional().transform((v) => v === "on"),
  engine: text("Motorização", 100),
  powerHp: numberField("Potência", { min: 0, max: 5000, int: true }),
  torqueKgfm: numberField("Torque", { min: 0, max: 9999 }),
  acceleration: numberField("0 a 100 km/h", { min: 0, max: 99 }),
  drivetrain: text("Tração", 40),
  cylinders: numberField("Cilindros", { min: 1, max: 16, int: true }),
  displacementCc: numberField("Cilindrada", { min: 0, max: 20000, int: true }),
  otherDetails: text("Outros detalhes", 2000),
  description: text("Descrição", 5000),
  highlights: z
    .string()
    .transform((v) => v.split(/\r?\n/).map((s) => s.trim()).filter(Boolean))
    .refine((l) => l.length <= 12, "Use no máximo 12 destaques.")
    .refine((l) => l.every((s) => s.length <= 120), "Cada destaque pode ter no máximo 120 caracteres."),
  internalNotes: text("Observações", 2000),
});

export type VehicleInput = z.infer<typeof vehicleSchema>;

const TEXT_KEYS = [
  "brand", "model", "version", "manufactureYear", "modelYear", "mileageKm", "color", "fuel", "transmission", "category",
  "price", "engine", "powerHp", "torqueKgfm", "acceleration", "drivetrain", "cylinders", "displacementCc",
  "otherDetails", "description", "highlights", "internalNotes",
];

export function parseVehicleForm(formData: FormData) {
  const raw = Object.fromEntries(formData);
  const values: Record<string, string> = {};
  for (const k of TEXT_KEYS) values[k] = typeof raw[k] === "string" ? (raw[k] as string) : "";
  values.showPrice = raw.showPrice === "on" ? "on" : "";
  const allowed = new Set<string>(HIDEABLE_FIELDS.map((f) => f.key));
  const hidden = formData.getAll("hidden").map(String).filter((k) => allowed.has(k));
  values.hidden = hidden.join(",");

  const parsed = vehicleSchema.safeParse(raw);
  if (parsed.success) return { ok: true as const, data: parsed.data, hidden, values };

  const fieldErrors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return {
    ok: false as const,
    state: { status: "error", message: "Confira os campos destacados.", fieldErrors, values } satisfies ActionState,
  };
}

/** Do formulário para as colunas do banco (só colunas que o usuário tem permissão de gravar). */
export function toDbRow(d: VehicleInput, hidden: string[]) {
  return {
    brand: d.brand,
    model: d.model,
    version: d.version,
    manufacture_year: d.manufactureYear,
    model_year: d.modelYear,
    mileage_km: d.mileageKm,
    color: d.color,
    fuel: d.fuel,
    transmission: d.transmission,
    category: d.category,
    price: d.price,
    show_price: d.showPrice,
    engine: d.engine,
    power_hp: d.powerHp,
    torque_kgfm: d.torqueKgfm,
    acceleration_0_100: d.acceleration,
    drivetrain: d.drivetrain,
    cylinders: d.cylinders,
    displacement_cc: d.displacementCc,
    other_details: d.otherDetails,
    description: d.description,
    highlights: d.highlights,
    internal_notes: d.internalNotes,
    hidden_fields: hidden,
  };
}
