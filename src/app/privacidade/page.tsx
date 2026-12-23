import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { Wordmark } from "@/components/ui/Wordmark";

export const metadata: Metadata = { title: "Como os dados são tratados", robots: { index: true, follow: true } };

const H = "mt-12 font-brand text-[1.5rem] font-light text-[#efefed]";

export default function PrivacidadePage() {
  return (
    <div className="min-h-svh bg-black text-[#e6e6e3]">
      <header className="px-6 py-6 lg:px-12">
        <Wordmark />
      </header>
      <main className="mx-auto max-w-[42rem] px-6 pb-24 text-[1.0625rem] leading-[1.7]">
        <h1 className="font-brand text-[clamp(2rem,1.2rem+3vw,3rem)] font-light leading-[1.1] text-[#efefed]" style={{ fontStretch: "118%" }}>
          Como os dados são tratados
        </h1>
        <p className="mt-6 text-[#9d9d9a]">
          Esta página descreve, em linguagem simples, o que o showroom digital registra quando você abre a página de um veículo ou pede contato.
        </p>

        <h2 className={H}>Quando você pede informações ou agenda uma visita</h2>
        <p className="mt-3">
          Guardamos o nome e o telefone que você digitou, o veículo de interesse, o tipo de pedido, a data e o período preferidos (quando há visita ou test drive), a forma como você chegou à página
          (etiqueta NFC, QR Code ou link) e a data e hora do pedido, além do registro de que você autorizou o contato. Esses dados são entregues à loja do veículo, que os usa para responder ao seu pedido.
        </p>

        <h2 className={H}>Quando você apenas abre a página</h2>
        <p className="mt-3">
          Contamos a visita para que a loja saiba quais veículos despertam interesse. Para isso usamos um identificador anônimo que muda todos os dias e é calculado a partir do seu acesso. O endereço de IP não é guardado e não usamos cookies de rastreamento.
          O identificador serve para não contar a mesma pessoa várias vezes e para barrar abusos. Também contamos os cliques no botão de WhatsApp.
        </p>

        <h2 className={H}>O que não fazemos</h2>
        <p className="mt-3">Não vendemos nem compartilhamos seus dados com terceiros para publicidade e não acompanhamos você em outros sites.</p>

        <h2 className={H}>Seus direitos</h2>
        <p className="mt-3">
          Você pode pedir à loja que confirme, corrija ou apague os dados do seu contato. A loja consegue apagar o registro pelo próprio painel. Para qualquer dúvida, fale diretamente com a loja do veículo.
        </p>

        <p className="mt-12 text-[0.875rem] text-[#9d9d9a]">
          Plataforma: {BRAND.name}. Este texto descreve o funcionamento técnico do sistema e deve ser revisado pela loja e por um advogado antes do uso comercial.
        </p>
      </main>
    </div>
  );
}
