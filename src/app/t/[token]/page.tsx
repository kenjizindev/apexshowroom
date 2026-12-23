import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AtSign, MapPin, MessageCircle, Phone } from "lucide-react";
import { createPublicClient } from "@/lib/supabase/public";
import { buildWhatsAppUrl } from "@/lib/showroom";
import { TOKEN_RE } from "@/lib/tags";
import { mediaUrl } from "@/lib/vehicles";

// Sempre consulta o banco: a etiqueta pode trocar de carro a qualquer momento e o endereço não pode ficar guardado em cache.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Etiqueta", robots: { index: false, follow: false } };

interface Store {
  name: string;
  logo_path: string | null;
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  instagram: string | null;
}
type Resolved = { state: "linked"; slug: string } | { state: "free"; store: Store } | null;

export default async function EtiquetaPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ via?: string }> }) {
  const { token } = await params;
  const { via } = await searchParams;
  if (!TOKEN_RE.test(token)) notFound();

  const { data, error } = await createPublicClient().rpc("resolve_tag", { p_token: token });
  if (error) throw new Error("resolve_tag falhou");
  const r = data as Resolved;
  if (!r) notFound();

  // Etiqueta ligada a um veículo publicado: segue para a página dele (redirecionamento temporário).
  // A origem (nfc ou qr) segue na URL só até a página abrir: lá ela é lida, guardada na visita e apagada do endereço.
  if (r.state === "linked") redirect(via === "nfc" || via === "qr" ? `/v/${r.slug}?via=${via}&t=${token}` : `/v/${r.slug}`);

  const s = r.store;
  const wa = s.whatsapp ? buildWhatsAppUrl(s.whatsapp, `Olá! Li uma etiqueta na ${s.name} e gostaria de conhecer os veículos disponíveis.`) : null;
  const link = "inline-flex items-center gap-3 text-[#9d9d9a] transition-colors duration-150 hover:text-white";
  return (
    <div className="flex min-h-svh flex-col bg-black text-[#e6e6e3]">
      <header className="flex items-center gap-3 px-6 py-6 lg:px-12">
        {s.logo_path ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mediaUrl(s.logo_path)} alt="" className="h-9 w-auto max-w-[8rem] object-contain" />
        ) : null}
        <span className="font-brand text-[0.875rem] font-semibold text-[#efefed]" style={{ fontStretch: "118%" }}>
          {s.name}
        </span>
      </header>
      <main className="mx-auto flex w-full max-w-[44rem] flex-1 flex-col justify-center px-6 pb-24">
        <h1 className="font-brand text-[clamp(2rem,1.2rem+3vw,3.25rem)] font-light leading-[1.1] tracking-[-0.015em] text-[#efefed]" style={{ fontStretch: "118%" }}>
          Este veículo não está em exposição agora
        </h1>
        <p className="mt-4 text-[1.25rem] leading-[1.5] text-[#9d9d9a]">Fale com a {s.name} para conhecer os veículos disponíveis.</p>
        <div className="mt-8 flex flex-col items-start gap-5">
          {wa ? (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-[0.9375rem] font-medium text-black transition-colors duration-150 hover:bg-white/85">
              <MessageCircle size={18} strokeWidth={1.5} aria-hidden="true" />
              Falar no WhatsApp
            </a>
          ) : null}
          <ul className="flex flex-col gap-3 text-[1.0625rem]">
            {s.address ? (
              <li className="flex items-start gap-3">
                <MapPin size={18} strokeWidth={1.5} className="mt-1 shrink-0 text-[#9d9d9a]" aria-hidden="true" />
                {s.address}
              </li>
            ) : null}
            {s.phone ? (
              <li>
                <a href={`tel:+${s.phone}`} className={link}>
                  <Phone size={18} strokeWidth={1.5} aria-hidden="true" />
                  Ligar para a loja
                </a>
              </li>
            ) : null}
            {s.instagram ? (
              <li>
                <a href={`https://instagram.com/${s.instagram}`} target="_blank" rel="noopener noreferrer" className={link}>
                  <AtSign size={18} strokeWidth={1.5} aria-hidden="true" />@{s.instagram}
                </a>
              </li>
            ) : null}
          </ul>
        </div>
      </main>
    </div>
  );
}
