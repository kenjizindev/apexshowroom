import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/actions";
import { SITE_URL } from "@/lib/env";
import { ensureOrganizationFromMetadata } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";

/**
 * Destino dos links enviados por e-mail (confirmação de cadastro e recuperação de senha).
 * Aceita os dois formatos do Supabase: ?code=... (PKCE, modelo padrão) e ?token_hash=...&type=...
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  if (process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL) {
    return NextResponse.json({ error: "NEXT_PUBLIC_SITE_URL precisa estar configurada." }, { status: 503 });
  }
  const origin = SITE_URL;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNext(searchParams.get("next"));

  const supabase = await createClient();
  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }

  if (!ok) return NextResponse.redirect(`${origin}/entrar?erro=link`);

  await ensureOrganizationFromMetadata(supabase);
  return NextResponse.redirect(`${origin}${type === "recovery" ? "/redefinir-senha" : next}`);
}
