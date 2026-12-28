/** Utilidades de cor para o seletor da demonstração (e, na Fase 3, para a cor de destaque de cada veículo). */

const GROUND = "#000000";

export interface Paint {
  id: string;
  name: string;
  /** Cor da carroceria ilustrada. */
  paint: string;
  /** Cor de destaque da página (mesma da carroceria, exceto quando ela sumiria no fundo preto). */
  accent: string;
}

/** Paleta curada de 8 cores. A cor da loja é o padrão; o dono troca por veículo antes de publicar. */
export const PAINTS: Paint[] = [
  { id: "champanhe", name: "Champanhe", paint: "#cdb88b", accent: "#cdb88b" },
  { id: "prata", name: "Prata", paint: "#b8bcc2", accent: "#b8bcc2" },
  { id: "vermelho", name: "Vermelho", paint: "#c4262a", accent: "#c4262a" },
  { id: "azul", name: "Azul", paint: "#2f6fd1", accent: "#2f6fd1" },
  { id: "verde", name: "Verde", paint: "#3a9a6e", accent: "#3a9a6e" },
  { id: "laranja", name: "Laranja", paint: "#e0641f", accent: "#e0641f" },
  { id: "amarelo", name: "Amarelo", paint: "#e3b91b", accent: "#e3b91b" },
  { id: "branco", name: "Branco", paint: "#ecebe8", accent: "#ecebe8" },
  // O preto some no fundo da página: a carroceria é preta, e o destaque usa um cinza claro.
  { id: "preto", name: "Preto", paint: "#1c1c1e", accent: "#9a9a9f" },
];

export const normalizeHex = (raw: string): string | null => {
  const m = raw.trim().match(/^#?([0-9a-f]{6})$/i);
  return m ? `#${m[1].toLowerCase()}` : null;
};

const channel = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};

/** Razão de contraste WCAG entre duas cores hex. */
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** Uma cor livre só é aceita se tiver pelo menos 3:1 sobre o fundo escuro da página. */
export const readableOnGround = (hex: string) => contrast(hex, GROUND) >= 3;

/** Preto ou branco: o que ler melhor sobre a cor de destaque. */
export const inkOn = (hex: string) => (contrast(hex, "#000000") >= contrast(hex, "#ffffff") ? "#000000" : "#ffffff");
