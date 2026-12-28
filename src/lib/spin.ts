import { SUPABASE_URL } from "@/lib/env";

/** Regras do giro 360° (as mesmas do banco, na função replace_vehicle_360). */
export const SPIN_BUCKET = "vehicle-360";
export const SPIN_MIN = 8;
export const SPIN_MAX = 36;

export const spinUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/${SPIN_BUCKET}/${path}`;

const SIDES = [
  "Frente",
  "Frente, lado do motorista",
  "Lado do motorista",
  "Traseira, lado do motorista",
  "Traseira",
  "Traseira, lado do passageiro",
  "Lado do passageiro",
  "Frente, lado do passageiro",
];

/** Onde a pessoa está em cada foto. Começa na frente e anda sempre para a própria direita, olhando para o carro. */
export const spinSide = (index: number, total: number) => SIDES[Math.round((index / total) * 8) % 8];

export type ShotIssue = "dark" | "bright" | "blurry";
export const ISSUE_TEXT: Record<ShotIssue, string> = {
  dark: "Ficou escura. Procure mais luz.",
  bright: "Ficou clara demais. Evite o sol direto.",
  blurry: "Parece tremida. Segure firme antes de tocar.",
};

export interface ShotStats {
  light: number;
  sharp: number;
}

/** Luz média (0 a 255) e nitidez (variação das bordas), medidas numa cópia pequena da foto, no próprio aparelho. */
export function measureShot(source: CanvasImageSource): ShotStats {
  const w = 320;
  const h = 240;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { light: 128, sharp: 0 };
  ctx.drawImage(source, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const gray = new Float32Array(w * h);
  let light = 0;
  for (let i = 0; i < gray.length; i++) {
    gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    light += gray[i];
  }
  let sum = 0;
  let squares = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const edge = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w];
      sum += edge;
      squares += edge * edge;
    }
  }
  const n = (w - 2) * (h - 2);
  return { light: light / gray.length, sharp: squares / n - (sum / n) ** 2 };
}

/** A nitidez depende do carro e do fundo, por isso é comparada com as outras fotos do mesmo giro. */
export function shotIssue(shot: ShotStats, others: ShotStats[]): ShotIssue | null {
  if (shot.light < 45) return "dark";
  if (shot.light > 215) return "bright";
  if (others.length < 3) return null;
  const sorted = others.map((o) => o.sharp).sort((a, b) => a - b);
  return shot.sharp < sorted[Math.floor(sorted.length / 2)] * 0.35 ? "blurry" : null;
}
