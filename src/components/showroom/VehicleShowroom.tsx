import { ArrowUpRight, AtSign, MapPin, MessageCircle, Phone } from "lucide-react";
import { ContactSection } from "./ContactSection";
import { CarModelViewer } from "./CarModelViewer";
import { Gallery } from "./Gallery";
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
  const sold = v.status === "sold";
  const price = v.price !== null && !sold ? formatPrice(v.price) : null;
  const frames = v.frames_360 ?? [];
  // Um ou outro: com giro 360° ou 3D, a página não mostra as fotos.
  const hasStage = frames.length > 1 || Boolean(v.models_3d?.exterior || v.models_3d?.interior);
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
    <div style={{ ["--accent" as string]: v.accent_color }} className={`min-h-svh bg-black font-sans text-[1.0625rem] leading-[1.6] text-[#e6e6e3] ${sold ? "" : "pb-24 lg:pb-0"}`}>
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
        <section className="mx-auto grid max-w-[110rem] items-end gap-6 px-4 pb-5 pt-7 sm:gap-8 sm:px-6 sm:pt-8 lg:grid-cols-[1.5fr_1fr] lg:gap-16 lg:px-12 lg:pb-10 lg:pt-12">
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
              <WhatsAppLink href={buildWhatsAppUrl(wa, whatsappMessage(v))} slug={v.slug} track={!v.preview} className={`${primaryButton} max-lg:hidden`}>
                <MessageCircle size={18} strokeWidth={1.5} aria-hidden="true" />
                Falar no WhatsApp
              </WhatsAppLink>
            ) : v.store.phone ? (
              <a href={phoneUrl!} className={`${primaryButton} max-lg:hidden`}>
                <Phone size={18} strokeWidth={1.5} aria-hidden="true" />
                Ligar para a loja
              </a>
            ) : null}
          </div>
        </section>

        {hasStage ? <CarModelViewer title={fullTitle(v)} frames={frames} models={v.models_3d ?? { exterior: null, interior: null }} /> : <Gallery images={v.images} title={fullTitle(v)} />}

        {price || stats.length > 0 ? (
          <section aria-label="Preço e números principais" className="mx-auto max-w-[110rem] px-4 pb-16 pt-10 sm:px-6 lg:px-12 lg:pb-24 lg:pt-14">
            <div className="flex flex-col gap-8 border-y border-white/[.09] py-8 lg:flex-row lg:items-end lg:justify-between lg:gap-16">
              {price ? (
                <p className="shrink-0">
                  <span className={`block text-[0.875rem] ${DIM}`}>Preço</span>
                  <span className="num mt-2 block font-brand text-[clamp(2.25rem,1.6rem+2.6vw,3.75rem)] font-light leading-none text-[var(--accent)]" style={wide}>
                    {price}
                  </span>
                </p>
              ) : null}
              {stats.length > 0 ? (
                <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:flex sm:flex-wrap sm:gap-x-12">
                  {stats.map((s) => (
                    <div key={s.label}>
                      <dt className={`text-[0.875rem] ${DIM}`}>{s.label}</dt>
                      <dd className="num mt-2 whitespace-nowrap font-brand text-[clamp(1.375rem,1.1rem+1.1vw,2rem)] font-light leading-none text-[#efefed]" style={wide}>
                        {s.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>
          </section>
        ) : (
          <div className="h-16" />
        )}

        {specs.length > 0 || v.other_details || v.highlights.length > 0 || v.description ? (
          <div className="mx-auto grid max-w-[110rem] gap-16 px-4 sm:px-6 pb-16 lg:grid-cols-2 lg:gap-24 lg:px-12 lg:pb-24">
            {specs.length > 0 || v.other_details ? (
              <section>
                <h2 className={H2} style={wide}>
                  <span className="view-rise">Ficha técnica</span>
                </h2>
                <dl className="mt-8 grid grid-cols-2 gap-x-6 sm:gap-x-10">
                  {specs.map((r) => (
                    <div key={r.label} className="border-t border-white/[.09] py-4">
                      <dt className={`text-[0.875rem] ${DIM}`}>{r.label}</dt>
                      <dd className="num mt-0.5 break-words text-[1.0625rem] leading-[1.35] sm:text-[1.25rem] text-[#efefed]">{r.value}</dd>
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
          <section id="contato" className="mx-auto grid max-w-[110rem] gap-10 px-4 sm:px-6 pb-16 lg:grid-cols-2 lg:gap-24 lg:px-12 lg:pb-24">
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

        <section className="mx-auto grid max-w-[110rem] gap-8 px-4 sm:px-6 pb-16 lg:grid-cols-2 lg:gap-24 lg:px-12 lg:pb-24">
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

      {!sold && (wa || phoneUrl) ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0c0c0c] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              {price ? <p className="num truncate text-[1.0625rem] font-medium leading-tight text-white">{price}</p> : <p className="truncate text-[0.9375rem] leading-tight text-white">{heading}</p>}
              <a href="#contato" className={`inline-flex min-h-9 items-center text-[0.875rem] underline underline-offset-4 ${DIM}`}>
                Agendar visita
              </a>
            </div>
            {wa ? (
              <WhatsAppLink href={buildWhatsAppUrl(wa, whatsappMessage(v))} slug={v.slug} track={!v.preview} className={`${primaryButton} shrink-0 px-6`}>
                <MessageCircle size={18} strokeWidth={1.5} aria-hidden="true" />
                WhatsApp
              </WhatsAppLink>
            ) : (
              <a href={phoneUrl!} className={`${primaryButton} shrink-0 px-6`}>
                <Phone size={18} strokeWidth={1.5} aria-hidden="true" />
                Ligar
              </a>
            )}
          </div>
        </div>
      ) : null}

      <footer className={`mx-auto max-w-[110rem] px-4 pb-12 sm:px-6 text-[0.875rem] lg:px-12 ${DIM}`}>Showroom digital por {BRAND.name}</footer>
    </div>
  );
}
