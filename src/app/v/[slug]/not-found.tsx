import { Wordmark } from "@/components/ui/Wordmark";

export const metadata = { title: "Veículo não encontrado", robots: { index: false } };

export default function VeiculoNaoEncontrado() {
  return (
    <div className="flex min-h-svh flex-col bg-black text-[#e6e6e3]">
      <header className="px-6 py-6 lg:px-12">
        <Wordmark />
      </header>
      <main className="mx-auto flex w-full max-w-[40rem] flex-1 flex-col justify-center px-6 pb-24">
        <h1 className="font-brand text-[clamp(2rem,1.2rem+3vw,3rem)] font-light leading-[1.1] text-[#efefed]" style={{ fontStretch: "118%" }}>
          Este veículo não está disponível
        </h1>
        <p className="mt-4 text-[1.25rem] leading-[1.5] text-[#9d9d9a]">
          O endereço pode ter sido digitado errado ou a loja tirou o anúncio do ar. Peça o link atualizado à loja.
        </p>
      </main>
    </div>
  );
}
