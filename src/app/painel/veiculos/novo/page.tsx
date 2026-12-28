import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createVehicleAction } from "../actions";
import { VehicleForm } from "@/components/vehicles/VehicleForm";
import { requireStoreContext } from "@/lib/auth/context";
import { EMPTY_FORM } from "@/lib/vehicles";

export const metadata: Metadata = { title: "Cadastrar veículo" };

export default async function NovoVeiculoPage() {
  const { supabase, membership } = await requireStoreContext();
  const { count } = await supabase.from("vehicles").select("id", { count: "exact", head: true });
  if ((count ?? 0) >= membership.org.vehicle_limit) redirect("/painel/veiculos");

  // -mb-24 anula o respiro do fim da página: a barra "Salvar" fica sempre no rodapé, abaixo do botão de ajuda.
  return (
    <div className="mx-auto max-w-[56rem] -mb-24">
      <h1 className="font-brand text-title font-semibold" style={{ fontStretch: "108%" }}>
        Cadastrar veículo
      </h1>
      <p className="mt-1 mb-5 text-muted">Ele nasce como rascunho. Depois de salvar, você adiciona as fotos e publica.</p>
      <VehicleForm action={createVehicleAction} initial={EMPTY_FORM} submitLabel="Salvar rascunho" cancelHref="/painel/veiculos" />
    </div>
  );
}
