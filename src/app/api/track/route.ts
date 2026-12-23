import { NextResponse, type NextRequest } from "next/server";
import { isBot, visitorHash } from "@/lib/tracking";
import { createClient } from "@/lib/supabase/server";

const empty = () => new NextResponse(null, { status: 204 });

/**
 * Recebe o aviso "a página abriu" ou "clicou no WhatsApp". Sempre responde 204: o visitante não precisa saber
 * se contou ou não. Quem decide (duplicidade, limite, equipe da loja, veículo publicado) é a função do banco.
 */
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return new NextResponse(null, { status: 403 });
  if (isBot(request.headers.get("user-agent"))) return empty();

  let body: { slug?: unknown; event?: unknown; via?: unknown; t?: unknown };
  try {
    body = JSON.parse(await request.text());
  } catch {
    return empty();
  }
  const slug = typeof body.slug === "string" ? body.slug.slice(0, 100) : "";
  const event = body.event === "whatsapp_click" ? "whatsapp_click" : body.event === "view" ? "view" : null;
  const via = body.via === "nfc" || body.via === "qr" ? body.via : "direct";
  const token = typeof body.t === "string" && /^[0-9a-f]{16}$/.test(body.t) ? body.t : null;
  if (!slug || !event) return empty();

  // Com a sessão do usuário (se houver): a função do banco ignora a equipe da loja abrindo a própria página.
  const supabase = await createClient();
  await supabase.rpc("track_event", { p_slug: slug, p_event: event, p_origin: via, p_token: token, p_visitor: visitorHash(request.headers) });
  return empty();
}
