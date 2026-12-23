/**
 * Planos e limites. Na Fase 1 só descrevem o plano de teste; a Fase 2 guarda o plano da empresa
 * no banco e a Fase 3 aplica o limite no cadastro de veículos. Cobrança fica fora do MVP.
 */
export type PlanId = "teste";

export interface Plan {
  id: PlanId;
  label: string;
  vehicleLimit: number;
  userLimit: number;
}

export const PLANS: Record<PlanId, Plan> = {
  teste: { id: "teste", label: "Plano de teste", vehicleLimit: 10, userLimit: 3 },
};

export const DEFAULT_PLAN: PlanId = "teste";
