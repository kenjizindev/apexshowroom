"use client";

export default function PainelError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-[32rem] pt-16 text-center">
      <h1 className="font-brand text-title font-semibold" style={{ fontStretch: "108%" }}>
        Não foi possível carregar esta página
      </h1>
      <p className="mt-2 text-muted">Pode ser uma falha passageira de conexão. Tente de novo; se continuar, avise o suporte.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex h-9 max-lg:h-11 items-center rounded-full bg-primary px-4 text-[0.8125rem] font-medium text-primary-ink transition-colors duration-150 hover:bg-white/85"
      >
        Tentar de novo
      </button>
    </div>
  );
}
