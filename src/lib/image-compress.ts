/**
 * Reduz a foto NO NAVEGADOR antes de enviar: lado maior de até `maxSide` px e WebP (JPEG se o navegador não gerar WebP).
 * Fotos de celular de 5 a 10 MB viram algo em torno de 300 a 600 KB, o que poupa o armazenamento e deixa a página rápida.
 */
export async function compressImage(file: File, maxSide = 2000, quality = 0.82): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`Não foi possível ler "${file.name}". Use fotos JPG, PNG ou WebP.`);
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Seu navegador não conseguiu preparar a foto.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const toBlob = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  const webp = await toBlob("image/webp");
  if (webp && webp.type === "image/webp") return webp;
  const jpeg = await toBlob("image/jpeg");
  if (jpeg) return jpeg;
  throw new Error(`Não foi possível preparar "${file.name}".`);
}
