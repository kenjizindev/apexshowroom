import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_KEY, SUPABASE_URL, hasSupabaseEnv } from "@/lib/env";

const GUEST_ONLY = ["/entrar", "/cadastrar", "/recuperar-senha"];
const isProtected = (path: string) =>
  path === "/painel" || path.startsWith("/painel/") || path.startsWith("/previa/") || path === "/criar-loja";

/** Copia cookies e cabeçalhos de cache da resposta do Supabase para um redirecionamento. */
function redirectKeepingSession(request: NextRequest, from: NextResponse, pathname: string, search = "") {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = search;
  const res = NextResponse.redirect(url);
  from.cookies.getAll().forEach((c) => res.cookies.set(c));
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header);
    if (value) res.headers.set(header, value);
  }
  return res;
}

export async function updateSession(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Sem as chaves do Supabase o painel não funciona: mostra o passo a passo em vez de quebrar.
  if (!hasSupabaseEnv()) {
    if (isProtected(path) || GUEST_ONLY.includes(path)) {
      const url = request.nextUrl.clone();
      url.pathname = "/configurar";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options));
        Object.entries(headers).forEach(([key, value]) => supabaseResponse.headers.set(key, value));
      },
    },
  });

  // Nada pode rodar entre createServerClient e getClaims: é ele que renova e VERIFICA o token.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  if (!signedIn && isProtected(path)) {
    return redirectKeepingSession(request, supabaseResponse, "/entrar", `?next=${encodeURIComponent(path)}`);
  }
  if (signedIn && GUEST_ONLY.includes(path)) {
    return redirectKeepingSession(request, supabaseResponse, "/painel");
  }
  return supabaseResponse;
}
