import { Wordmark } from "@/components/ui/Wordmark";

export const metadata = { title: "Veículo não encontrado", robots: { index: false } };

export default function VeiculoNaoEncontrado() {
  return (
    <div className="flex min-h-svh flex-col bg-[var(--stage)] text-[#efefed]">
      <header className="px-6 py-6 lg:px-12">
        <Wordmark />
      </header>
      <main className="flex w-full flex-1 flex-col justify-end px-6 pb-16 lg:px-12">
        <h1 className="showroom-h2 max-w-[60rem]">
          Este veículo não está disponível
        </h1>
        <p className="mt-6 max-w-[40rem] text-[1.25rem] leading-[1.5]">
          O endereço pode ter sido digitado errado ou a loja tirou o anúncio do ar. Peça o link atualizado à loja.
        </p>
      </main>
    </div>
  );
}
