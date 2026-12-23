import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface OrgRow {
  id: string;
  name: string;
  plan: string;
  subscription_status: string;
  vehicle_limit: number;
  user_limit: number;
  brand_color: string;
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  instagram: string | null;
  description: string | null;
  logo_path: string | null;
}

export interface AppContext {
  supabase: Awaited<ReturnType<typeof createClient>>;
  user: { id: string; email: string; name: string | null };
  membership: { role: "admin" | "staff"; org: OrgRow } | null;
}

const ORG_COLUMNS =
  "id, name, plan, subscription_status, vehicle_limit, user_limit, brand_color, phone, whatsapp, address, instagram, description, logo_path";

/**
 * Quem está logado e de qual loja. Usa getClaims() (token verificado), nunca getSession().
 * As permissões de verdade ficam no banco (RLS); isto só decide o que mostrar e para onde redirecionar.
 * `cache` evita repetir as consultas dentro da mesma requisição.
 */
export const getAppContext = cache(async (): Promise<AppContext | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const [{ data: profile }, { data: member }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", claims.sub).maybeSingle(),
    supabase
      .from("organization_members")
      .select(`role, organizations (${ORG_COLUMNS})`)
      .eq("user_id", claims.sub)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  const org = (member as { organizations: OrgRow | OrgRow[] | null } | null)?.organizations;
  const orgRow = Array.isArray(org) ? org[0] : org;

  return {
    supabase,
    user: { id: claims.sub, email: String(claims.email ?? ""), name: (profile as { full_name: string | null } | null)?.full_name ?? null },
    membership: member && orgRow ? { role: (member as { role: "admin" | "staff" }).role, org: orgRow } : null,
  };
});

/** Páginas do painel: exige login e loja. */
export async function requireStoreContext() {
  const ctx = await getAppContext();
  if (!ctx) redirect("/entrar");
  if (!ctx.membership) redirect("/criar-loja");
  return { ...ctx, membership: ctx.membership };
}

/** Páginas só de administrador. Funcionário volta ao painel (o banco também bloqueia). */
export async function requireAdminContext() {
  const ctx = await requireStoreContext();
  if (ctx.membership.role !== "admin") redirect("/painel");
  return ctx;
}

/**
 * Cadastro de empresa em duas etapas: o formulário guarda o nome da loja nos metadados do usuário
 * e a loja é criada assim que há sessão confirmada (a função create_organization exige login).
 */
export async function ensureOrganizationFromMetadata(supabase: AppContext["supabase"]) {
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  const storeName = user?.user_metadata?.company_name;
  if (!user || typeof storeName !== "string" || storeName.trim().length < 2) return;
  const { count } = await supabase
    .from("organization_members")
    .select("user_id", { count: "exact", head: true })
    .eq("user_id", user.id);
  if (count === 0) {
    const fullName = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : null;
    await supabase.rpc("create_organization", { p_name: storeName, p_full_name: fullName });
  }
}
