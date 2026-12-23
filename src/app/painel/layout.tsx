import { AppShell } from "@/components/shell/AppShell";
import { requireStoreContext } from "@/lib/auth/context";

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  // O proxy já barra quem não está logado; aqui confirmamos de novo no servidor e carregamos a loja.
  const { supabase, user, membership } = await requireStoreContext();
  const { count } = await supabase.from("vehicles").select("id", { count: "exact", head: true });

  return (
    <AppShell
      usage={{ planLabel: membership.org.plan === "teste" ? "Plano de teste" : "Plano", vehiclesUsed: count ?? 0, vehicleLimit: membership.org.vehicle_limit }}
      account={{ storeName: membership.org.name, userName: user.name ?? user.email, role: membership.role }}
    >
      {children}
    </AppShell>
  );
}
