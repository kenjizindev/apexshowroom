const OK: Record<string, string> = {
  vinculada: "Etiqueta vinculada ao veículo.",
  desvinculada: "Etiqueta desvinculada. O endereço continua o mesmo: ligue a outro veículo quando quiser.",
  renomeada: "Nome da etiqueta salvo.",
  excluida: "Etiqueta excluída.",
};

/** Mensagem de retorno de uma ação (?ok=... ou ?erro=...). */
export function Flash({ ok, erro }: { ok?: string; erro?: string }) {
  const text = erro ?? (ok ? OK[ok] : undefined);
  if (!text) return null;
  return (
    <p role={erro ? "alert" : "status"} className={`mb-4 rounded-xl bg-surface px-4 py-3 text-[0.875rem] ${erro ? "text-negative" : "text-ink"}`}>
      {text}
    </p>
  );
}

export function ProvisionalNotice() {
  return (
    <p role="note" className="mb-4 rounded-xl bg-surface px-4 py-3 text-[0.875rem] leading-[1.5] text-ink">
      <span className="text-[#d9a441]">Atenção:</span> este sistema está rodando num endereço provisório. Não grave etiquetas NFC físicas nem imprima QR Codes agora: o endereço
      fica gravado no chip e, se o domínio mudar, será preciso regravar todas. Use as etiquetas de teste só para conferir o funcionamento.
    </p>
  );
}
