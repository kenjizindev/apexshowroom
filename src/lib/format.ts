import { BRAND } from "@/config/brand";

const intFmt = new Intl.NumberFormat(BRAND.locale);

/** Inteiro com separador de milhar: 1.284 */
export const formatInt = (n: number) => intFmt.format(n);

/** Dia e mês curtos no fuso da loja: 17/11 */
export const formatDayMonth = (d: Date) =>
  new Intl.DateTimeFormat(BRAND.locale, { day: "2-digit", month: "2-digit", timeZone: BRAND.timeZone }).format(d);

/** Hora no fuso da loja: 14:32 */
export const formatTime = (d: Date) =>
  new Intl.DateTimeFormat(BRAND.locale, { hour: "2-digit", minute: "2-digit", timeZone: BRAND.timeZone }).format(d);

/** Telefone brasileiro só com dígitos (com ou sem 55) no formato (11) 98888-7777. */
export function formatPhoneBr(digits: string) {
  const d = digits.startsWith("55") && digits.length >= 12 ? digits.slice(2) : digits;
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return digits;
}
