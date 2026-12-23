/** Variáveis públicas do Supabase. A chave "publishable" pode ficar no navegador: quem protege os dados é o RLS. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export const hasSupabaseEnv = () => SUPABASE_URL.startsWith("http") && SUPABASE_KEY.length > 10;

/** Endereço público do sistema (links de e-mail, convites, sitemap e SEO). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
