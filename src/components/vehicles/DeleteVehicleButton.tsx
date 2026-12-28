"use client";

import { deleteVehicleAction } from "@/app/painel/veiculos/actions";

export function DeleteVehicleButton({ id, title }: { id: string; title: string }) {
  return (
    <form
      action={deleteVehicleAction.bind(null, id)}
      onSubmit={(e) => {
        if (!window.confirm(`Excluir "${title}"? As fotos também serão apagadas e isso não pode ser desfeito.`)) e.preventDefault();
      }}
    >
      <button type="submit" className="h-9 max-lg:h-11 rounded-full border border-control px-4 text-[0.8125rem] font-medium text-negative transition-colors duration-150 hover:bg-raised">
        Excluir veículo
      </button>
    </form>
  );
}
