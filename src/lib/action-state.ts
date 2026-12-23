/** Estado devolvido por todas as Server Actions de formulário (arquivo seguro para componentes de cliente). */
export interface ActionState {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Valores digitados (nunca senhas), para o formulário não ficar em branco após um erro. */
  values?: Record<string, string>;
  /** Dados extras de sucesso (por exemplo, o link de convite gerado). */
  data?: Record<string, string>;
}

export const idle: ActionState = { status: "idle" };
