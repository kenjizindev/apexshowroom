import { NextResponse, type NextRequest } from "next/server";
import QRCode from "qrcode";
import { getAppContext } from "@/lib/auth/context";
import { UUID_RE } from "@/lib/media";
import { tagName, tagUrl } from "@/lib/tags";

/** QR Code da etiqueta em SVG ou PNG (só para quem é da loja dona da etiqueta). */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return new NextResponse("Não encontrado", { status: 404 });
  const ctx = await getAppContext();
  if (!ctx?.membership) return new NextResponse("Entre novamente", { status: 401 });

  const { data } = await ctx.supabase.from("nfc_tags").select("token, label").eq("id", id).maybeSingle();
  if (!data) return new NextResponse("Não encontrado", { status: 404 });
  const tag = data as { token: string; label: string | null };

  const format = request.nextUrl.searchParams.get("format") === "png" ? "png" : "svg";
  const download = request.nextUrl.searchParams.get("download") === "1";
  const text = tagUrl(tag.token, "qr");
  const opts = { margin: 4, errorCorrectionLevel: "M" as const, color: { dark: "#000000", light: "#ffffff" } };
  const safeName = tagName(tag).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "etiqueta";

  const headers: Record<string, string> = { "Cache-Control": "private, max-age=300" };
  if (download) headers["Content-Disposition"] = `attachment; filename="qr-${safeName}.${format}"`;

  if (format === "png") {
    const buffer = await QRCode.toBuffer(text, { ...opts, type: "png", width: 1024 });
    return new NextResponse(new Uint8Array(buffer), { headers: { ...headers, "Content-Type": "image/png" } });
  }
  const svg = await QRCode.toString(text, { ...opts, type: "svg" });
  return new NextResponse(svg, { headers: { ...headers, "Content-Type": "image/svg+xml; charset=utf-8" } });
}
