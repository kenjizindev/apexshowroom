import { z } from "zod";
import { readableOnGround } from "@/lib/color";

const email = z.string().trim().toLowerCase().pipe(z.email("Digite um e-mail válido."));
const password = z
  .string()
  .min(8, "A senha precisa ter pelo menos 8 caracteres.")
  .max(72, "A senha pode ter no máximo 72 caracteres.");
const personName = z.string().trim().min(2, "Digite seu nome.").max(100, "Nome longo demais.");
const storeName = z.string().trim().min(2, "Digite o nome da loja.").max(80, "Nome longo demais (máximo 80).");

export const loginSchema = z.object({ email, password: z.string().min(1, "Digite sua senha."), next: z.string().optional() });
export const signUpSchema = z.object({ storeName, fullName: personName, email, password });
export const inviteSignUpSchema = z.object({ fullName: personName, password });
export const forgotSchema = z.object({ email });
export const resetSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "As senhas não são iguais." });
export const createStoreSchema = z.object({ storeName, fullName: personName.optional() });
export const inviteSchema = z.object({ email, role: z.enum(["admin", "staff"], { message: "Escolha o papel." }) });

/** Só dígitos; celular ou fixo brasileiro sem DDI ganha o 55 (formato do link wa.me). */
export function normalizePhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

const optionalPhone = z
  .string()
  .trim()
  .transform((v) => normalizePhone(v))
  .refine((v) => v === "" || /^[0-9]{10,13}$/.test(v), "Telefone inválido. Use DDD + número.");
const optionalWhatsapp = z
  .string()
  .trim()
  .transform((v) => normalizePhone(v))
  .refine((v) => v === "" || /^[0-9]{12,13}$/.test(v), "WhatsApp inválido. Use DDD + número.");

export const organizationSchema = z.object({
  name: storeName,
  phone: optionalPhone,
  whatsapp: optionalWhatsapp,
  address: z.string().trim().max(300, "Endereço longo demais (máximo 300).").optional().default(""),
  instagram: z
    .string()
    .trim()
    .transform((v) => v.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/\/.*$/, ""))
    .refine((v) => v === "" || /^[A-Za-z0-9._]{1,30}$/.test(v), "Use só o nome de usuário, como minhaloja."),
  description: z.string().trim().max(1000, "Descrição longa demais (máximo 1000).").optional().default(""),
  brandColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Escolha uma cor válida.")
    .refine((v) => readableOnGround(v), "Essa cor é escura demais para o fundo preto das páginas. Escolha uma mais clara."),
});

export const createTagsSchema = z.object({
  label: z.string().trim().max(60, "Nome longo demais (máximo 60).").optional().default(""),
  quantity: z.coerce.number({ message: "Informe a quantidade." }).int("Use um número inteiro.").min(1, "Use de 1 a 20.").max(20, "Use de 1 a 20."),
});
export const renameTagSchema = z.object({ label: z.string().trim().max(80, "Nome longo demais (máximo 80).") });
