import { NextResponse, type NextRequest } from "next/server";
import { isBot, visitorHash } from "@/lib/tracking";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { exceedsBodyLimit, hasSameOrigin } from "@/lib/request-security";

const empty = () => new NextResponse(null, { status: 204 });

/**
 * Recebe o aviso "a página abriu" ou "clicou no WhatsApp". Sempre responde 204: o visitante não precisa saber
 * se contou ou não. Quem decide (duplicidade, limite, equipe da loja, veículo publicado) é a função do banco.
 */
export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request) || exceedsBodyLimit(request, 4096)) return new NextResponse(null, { status: 403 });
  if (isBot(request.headers.get("user-agent"))) return empty();

  let body: { slug?: unknown; event?: unknown; via?: unknown; t?: unknown };
  try {
    if (!request.body) return empty();
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > 4096) { await reader.cancel(); return empty(); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return empty();
  }
  const slug = typeof body.slug === "string" ? body.slug.slice(0, 100) : "";
  const event = body.event === "whatsapp_click" ? "whatsapp_click" : body.event === "view" ? "view" : null;
  const via = body.via === "nfc" || body.via === "qr" ? body.via : "direct";
  const token = typeof body.t === "string" && /^[0-9a-f]{16}$/.test(body.t) ? body.t : null;
  if (!slug || !event) return empty();

  // Com a sessão do usuário (se houver): a função do banco ignora a equipe da loja abrindo a própria página.
  try {
    const session = await createClient();
    const { data: auth } = await session.auth.getClaims();
    await createAdminClient().rpc("track_event", {
      p_slug: slug, p_event: event, p_origin: via, p_token: token,
      p_visitor: visitorHash(request.headers), p_actor: typeof auth?.claims?.sub === "string" ? auth.claims.sub : null,
    });
  } catch {
    // Metrics are best-effort and must not affect the public vehicle page.
  }
  return empty();
}
