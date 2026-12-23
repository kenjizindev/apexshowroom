/**
 * Identidade do produto. É o ÚNICO lugar onde o nome do sistema aparece como texto fixo:
 * para renomear a plataforma, altere `name` e `shortName` aqui (o título do navegador acompanha).
 */
export const BRAND = {
  name: "Apex Showroom",
  shortName: "Apex",
  tagline: "O showroom digital que abre quando o cliente aproxima o celular do carro.",
  locale: "pt-BR",
  currency: "BRL",
  timeZone: "America/Sao_Paulo",
} as const;
