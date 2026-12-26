import { ArrowUpRight, AtSign, MapPin, MessageCircle, Phone } from "lucide-react";
import { ContactSection } from "./ContactSection";
import { CarModelViewer } from "./CarModelViewer";
import { ViewTracker } from "./ViewTracker";
import { WhatsAppLink } from "./WhatsAppLink";
import { BRAND } from "@/config/brand";
import { buildWhatsAppUrl, fullTitle, keyStats, specRows, whatsappMessage, type PublicVehicle } from "@/lib/showroom";
import { formatPrice, mediaUrl } from "@/lib/vehicles";

const DISPLAY = "font-brand font-light tracking-[-0.015em] text-[#efefed]";
const H2 = `${DISPLAY} overflow-hidden pb-[0.14em] text-[clamp(2rem,1.2rem+3.4vw,3.5rem)] leading-[1.05]`;
const DIM = "text-[#9d9d9a]";
const wide = { fontStretch: "118%" } as const;

const primaryButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-[0.9375rem] font-medium text-black transition-colors duration-150 hover:bg-white/85";
const quietLink = "inline-flex min-h-10 items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-[#d0d0cd] transition duration-150 hover:border-white/35 hover:bg-white/[.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-[.98]";

function formatStorePhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  const national = digits.startsWith("55") ? digits.slice(2) : digits;
  if (national.length === 11) return `(${national.slice(0, 2)}) ${national.slice(2, 7)}-${national.slice(7)}`;
  if (national.length === 10) return `(${national.slice(0, 2)}) ${national.slice(2, 6)}-${national.slice(6)}`;
  return `+${digits}`;
}

/**
 * Página pública do veículo (e a pré-visualização do painel). Recebe os dados já filtrados pelo banco:
 * o que a loja escondeu não chega até aqui. A cor de destaque vem do veículo ou, na falta, da loja.
 */
export function VehicleShowroom({ v }: { v: PublicVehicle }) {
  const heading = `${v.brand} ${v.model}`;
  // Só o ano não justifica uma seção de ficha técnica (ele já aparece nos números principais).
  const allSpecs = specRows(v);
  const specs = allSpecs.length > 1 ? allSpecs : [];
  const stats = keyStats(v);
  const vehicleFacts = [...(v.price !== null && v.status !== "sold" ? [{ label: "Preço", value: formatPrice(v.price) }] : []), ...stats];
  const sold = v.status === "sold";
  const reserved = v.status === "reserved";
  const wa = v.store.whatsapp;
  const subtitle = [v.version, v.manufacture_year && v.manufacture_year !== v.model_year ? `${v.manufacture_year}/${v.model_year}` : String(v.model_year)]
    .filter(Boolean)
    .join(", ");
  const genericWa = wa
    ? buildWhatsAppUrl(wa, `Olá! Vi a página do ${fullTitle(v)} na ${v.store.name} e gostaria de conhecer os veículos disponíveis.`)
    : null;
  const mapsUrl = v.store.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.store.address)}`
    : null;
  const phoneUrl = v.store.phone ? `tel:+${v.store.phone.replace(/\D/g, "")}` : null;
  const instagramUrl = v.store.instagram ? `https://instagram.com/${v.store.instagram.replace(/^@/, "")}` : null;

  return (
    <div style={{ ["--accent" as string]: v.accent_color }} className="min-h-svh bg-black font-sans text-[1.0625rem] leading-[1.6] text-[#e6e6e3]">
      {!v.preview ? <ViewTracker slug={v.slug} /> : null}
      <header className="mx-auto flex max-w-[110rem] flex-wrap items-center justify-between gap-x-3 gap-y-3 border-b border-white/[.06] px-4 py-4 sm:px-6 sm:py-5 lg:flex-nowrap lg:px-12">
        <div className="flex min-w-0 items-center gap-3">
          {v.store.logo_path ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mediaUrl(v.store.logo_path)} alt="" className="h-9 w-auto max-w-[8rem] object-contain" />
          ) : null}
          <span className="truncate font-brand text-[0.875rem] font-semibold text-[#efefed]" style={wide}>
            {v.store.name}
          </span>
        </div>
        <nav aria-label="Contato da loja" className="flex shrink-0 flex-wrap items-center justify-end gap-2 text-[0.875rem] sm:gap-3 lg:gap-5">
          {v.store.instagram ? (
            <a href={instagramUrl!} target="_blank" rel="noopener noreferrer" className={quietLink} aria-label={`Abrir Instagram de ${v.store.name}`}>
              <AtSign size={16} strokeWidth={1.5} aria-hidden="true" />
              <span className="hidden sm:inline">@{v.store.instagram}</span>
              <span className="sr-only sm:hidden">Instagram</span>
              <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </a>
          ) : null}
          {v.store.phone ? (
            <a href={phoneUrl!} className={quietLink} aria-label={`Ligar para ${v.store.name}`}>
              <Phone size={16} strokeWidth={1.5} aria-hidden="true" />
              <span className="hidden sm:inline">Ligar</span>
              <span className="sr-only sm:hidden">Ligar para a loja</span>
            </a>
          ) : null}
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-[110rem] items-end gap-6 px-4 pb-8 pt-7 sm:gap-8 sm:px-6 sm:pt-8 lg:grid-cols-[1.5fr_1fr] lg:gap-16 lg:px-12 lg:pb-10 lg:pt-12">
          <div className="min-w-0">
            {sold || reserved ? (
              <p className="mb-4 inline-flex h-8 items-center rounded-full border border-[var(--accent)] px-4 text-[0.875rem] text-[var(--accent)]">
                {sold ? "Vendido" : "Reservado"}
              </p>
            ) : null}
            <h1 className={`${DISPLAY} overflow-hidden pb-[0.14em] text-[clamp(2.5rem,1.1rem+5.5vw,6rem)] leading-[.98]`} style={wide}>
              <span className="rise">{heading}</span>
            </h1>
            <p className={`mt-2 text-[1.25rem] leading-[1.5] ${DIM}`}>{subtitle}</p>
          </div>
          <div className="flex flex-col items-start gap-5 lg:items-end lg:text-right">
            {sold ? <p className="text-[1.25rem] text-[#9d9d9a]">Este veículo já foi vendido.</p> : null}
            {sold ? (
              genericWa ? (
                <WhatsAppLink href={genericWa} slug={v.slug} track={!v.preview} className={primaryButton}>
                  <MessageCircle size={18} strokeWidth={1.5} aria-hidden="true" />
                  Ver outros veículos da loja
                </WhatsAppLink>
              ) : null
            ) : wa ? (
              <WhatsAppLink href={buildWhatsAppUrl(wa, whatsappMessage(v))} slug={v.slug} track={!v.preview} className={primaryButton}>
                <MessageCircle size={18} strokeWidth={1.5} aria-hidden="true" />
                Falar no WhatsApp
              </WhatsAppLink>
            ) : v.store.phone ? (
              <a href={phoneUrl!} className={primaryButton}>
                <Phone size={18} strokeWidth={1.5} aria-hidden="true" />
                Ligar para a loja
              </a>
            ) : null}
          </div>
        </section>

        <CarModelViewer title={fullTitle(v)} color={v.accent_color} models={v.models_3d} />

        {vehicleFacts.length > 0 ? (
          <section aria-label="Números principais" className="mx-auto max-w-[110rem] px-6 pb-20 pt-10 lg:px-12 lg:pb-24 lg:pt-12">
            <dl className="view-shift grid grid-cols-2 border-y border-white/[.09] py-6 sm:grid-cols-2 lg:grid-cols-4 sm:py-8">
              {vehicleFacts.map((s) => (
                <div key={s.label} className="py-3 sm:px-6 sm:py-2 sm:first:pl-0 sm:[&:not(:first-child)]:border-l sm:[&:not(:first-child)]:border-white/[.09]">
                  <dd className={`num font-brand text-[clamp(1.5rem,1rem+2.8vw,3.1rem)] font-light leading-none ${s.label === "Preço" ? "text-[var(--accent)]" : "text-[#d7d9dc]"}`} style={wide}>
                    {s.value}
                  </dd>
                  <dt className="mt-3 text-[0.7rem] uppercase tracking-[.16em] text-white/42">{s.label}</dt>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        {specs.length > 0 || v.other_details || v.highlights.length > 0 || v.description ? (
          <div className="mx-auto grid max-w-[110rem] gap-16 px-6 pb-16 lg:grid-cols-2 lg:gap-24 lg:px-12 lg:pb-24">
            {specs.length > 0 || v.other_details ? (
              <section>
                <h2 className={H2} style={wide}>
                  <span className="view-rise">Ficha técnica</span>
                </h2>
                <dl className="view-shift mt-8 grid grid-cols-1 gap-x-10 gap-y-7 sm:grid-cols-2">
                  {specs.map((r) => (
                    <div key={r.label}>
                      <dt className={`text-[0.875rem] ${DIM}`}>{r.label}</dt>
                      <dd className="num mt-0.5 text-[1.25rem] leading-[1.3] text-[#efefed]">{r.value}</dd>
                    </div>
                  ))}
                </dl>
                {v.other_details ? <p className={`mt-10 whitespace-pre-line ${DIM}`}>{v.other_details}</p> : null}
              </section>
            ) : null}
            {v.highlights.length > 0 || v.description ? (
              <div className="flex flex-col gap-14">
                {v.highlights.length > 0 ? (
                  <section>
                    <h2 className={H2} style={wide}>
                      <span className="view-rise">Destaques</span>
                    </h2>
                    <ul className="view-shift mt-8 flex flex-col gap-4">
                      {v.highlights.map((h) => (
                        <li key={h} className="flex items-baseline gap-4 text-[1.25rem] leading-[1.4] text-[#efefed]">
                          <span aria-hidden="true" className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                          {h}
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
                {v.description ? (
                  <section>
                    <h2 className={H2} style={wide}>
                      <span className="view-rise">Sobre o veículo</span>
                    </h2>
                    <p className="view-shift mt-8 whitespace-pre-line text-[1.0625rem] leading-[1.7]">{v.description}</p>
                  </section>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {!sold ? (
          <section id="contato" className="mx-auto grid max-w-[96rem] gap-10 px-6 pb-16 lg:grid-cols-2 lg:gap-24 lg:px-12 lg:pb-24">
            <div>
              <h2 className={H2} style={wide}>
                <span className="view-rise">Fale com a loja</span>
              </h2>
              <p className={`mt-6 max-w-[28rem] text-[1.25rem] leading-[1.5] ${DIM}`}>
                Peça mais informações ou combine uma visita. A loja responde pelo telefone que você informar.
              </p>
            </div>
            <ContactSection slug={v.slug} store={v.store.name} preview={v.preview} />
          </section>
        ) : null}

        <section className="mx-auto grid max-w-[96rem] gap-8 px-6 pb-16 lg:grid-cols-2 lg:gap-24 lg:px-12 lg:pb-24">
          <h2 className={H2} style={wide}>
            <span className="view-rise">{v.store.name}</span>
          </h2>
          <div className="view-shift flex flex-col items-start gap-6">
            {v.store.description ? <p className="whitespace-pre-line leading-[1.7]">{v.store.description}</p> : null}
            <ul className="flex flex-col gap-3 text-[1.0625rem]">
              {v.store.address && mapsUrl ? (
                <li>
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={`${quietLink} h-auto min-h-12 max-w-full rounded-2xl py-3 text-left`} aria-label={`Abrir endereço da ${v.store.name} no Google Maps`}>
                    <MapPin size={18} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
                    <span>{v.store.address}</span>
                    <ArrowUpRight size={15} strokeWidth={1.5} className="ml-auto shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ) : null}
              {v.store.phone ? (
                <li>
                  <a href={phoneUrl!} className={quietLink} aria-label={`Ligar para ${v.store.name}`}>
                    <Phone size={18} strokeWidth={1.5} aria-hidden="true" />
                    {formatStorePhone(v.store.phone)}
                  </a>
                </li>
              ) : null}
              {v.store.instagram ? (
                <li>
                  <a href={instagramUrl!} target="_blank" rel="noopener noreferrer" className={quietLink} aria-label={`Abrir Instagram de ${v.store.name}`}>
                    <AtSign size={18} strokeWidth={1.5} aria-hidden="true" />@{v.store.instagram}<ArrowUpRight size={15} strokeWidth={1.5} aria-hidden="true" />
                  </a>
                </li>
              ) : null}
            </ul>
            {!sold && wa ? (
              <WhatsAppLink href={buildWhatsAppUrl(wa, whatsappMessage(v))} slug={v.slug} track={!v.preview} className={primaryButton}>
                <MessageCircle size={18} strokeWidth={1.5} aria-hidden="true" />
                Falar no WhatsApp
              </WhatsAppLink>
            ) : null}
          </div>
        </section>
      </main>

      <footer className={`mx-auto max-w-[96rem] px-6 pb-12 text-[0.875rem] lg:px-12 ${DIM}`}>Showroom digital por {BRAND.name}</footer>
    </div>
  );
}
