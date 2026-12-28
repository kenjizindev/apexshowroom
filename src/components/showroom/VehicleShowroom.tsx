import { MapPin, MessageCircle, Phone } from "lucide-react";
import { ContactSection } from "./ContactSection";
import { CarModelViewer } from "./CarModelViewer";
import { Gallery } from "./Gallery";
import { InstagramIcon } from "./InstagramIcon";
import { Launch } from "./Launch";
import { ViewTracker } from "./ViewTracker";
import { WhatsAppLink } from "./WhatsAppLink";
import { BRAND } from "@/config/brand";
import { buildWhatsAppUrl, fullTitle, specRows, whatsappMessage, type PublicVehicle } from "@/lib/showroom";
import { inkOn } from "@/lib/color";
import { formatKm, formatPrice, mediaUrl } from "@/lib/vehicles";

const wide = { fontStretch: "118%" } as const;
const FRAME = "mx-auto max-w-[110rem] px-4 sm:px-6 lg:px-12";

const pill = "inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-7 text-[0.9375rem] font-medium transition duration-150 active:scale-[.97]";
const whiteButton = `${pill} bg-white text-black hover:bg-white/85`;
const blackButton = `${pill} bg-black text-white hover:bg-black/80`;
const textLink = "inline-flex min-h-11 items-center gap-2 underline-offset-4 transition-opacity duration-150 hover:underline active:opacity-70";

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
  // Só o ano não justifica uma seção de ficha técnica (ele já aparece no topo).
  const allSpecs = specRows(v);
  const specs = allSpecs.length > 1 ? allSpecs : [];
  const isFigure = (r: { label: string }) => r.label === "Potência" || r.label === "Torque";
  const figures = specs.filter(isFigure);
  const launch = v.acceleration_0_100 !== null && v.acceleration_0_100 > 0 ? v.acceleration_0_100 : null;
  const rows = specs.filter((r) => !isFigure(r) && !(launch !== null && r.label === "0 a 100 km/h"));
  const sold = v.status === "sold";
  const price = v.price !== null && !sold ? formatPrice(v.price) : null;
  const frames = v.frames_360 ?? [];
  // Um ou outro: com giro 360° ou 3D, a página não mostra as fotos.
  const hasStage = frames.length > 1 || Boolean(v.models_3d?.exterior || v.models_3d?.interior);
  const wa = v.store.whatsapp;
  const situation = sold ? "vendido pela" : v.status === "reserved" ? "reservado na" : "à venda na";
  const summary = [v.version, String(v.model_year), v.mileage_km !== null ? formatKm(v.mileage_km) : null].filter(Boolean).join(", ");
  const genericWa = wa
    ? buildWhatsAppUrl(wa, `Olá! Vi a página do ${fullTitle(v)} na ${v.store.name} e gostaria de conhecer os veículos disponíveis.`)
    : null;
  const vehicleWa = wa ? buildWhatsAppUrl(wa, whatsappMessage(v)) : null;
  const mapsUrl = v.store.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.store.address)}`
    : null;
  const phoneUrl = v.store.phone ? `tel:+${v.store.phone.replace(/\D/g, "")}` : null;
  const instagramUrl = v.store.instagram ? `https://instagram.com/${v.store.instagram.replace(/^@/, "")}` : null;
  const hasAbout = v.highlights.length > 0 || Boolean(v.description);
  const theme = {
    "--accent": v.accent_color,
    "--accent-ink": inkOn(v.accent_color),
    // O nome do carro ocupa a largura da tela: o tamanho sai do número de letras.
    "--name": heading.length,
    "--word": Math.max(v.brand.length, v.model.length),
    "--store": v.store.name.length,
  } as React.CSSProperties;

  return (
    <div style={theme} className={`min-h-svh bg-black font-sans text-[1.0625rem] leading-[1.6] text-[#efefed] ${sold ? "" : "max-lg:pb-24"}`}>
      {!v.preview ? <ViewTracker slug={v.slug} /> : null}
      <main>
        <div className="bg-[var(--stage)]">
          <header className={`${FRAME} flex items-center justify-between gap-4 pt-4 lg:pt-6`}>
            <div className="flex min-w-0 items-center gap-3">
              {v.store.logo_path ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaUrl(v.store.logo_path)} alt="" className="h-9 w-auto max-w-[8rem] object-contain" />
              ) : null}
              <span className="truncate font-brand text-[1rem] font-semibold" style={wide}>
                {v.store.name}
              </span>
            </div>
            <nav aria-label="Contato da loja" className="flex shrink-0 items-center gap-5 text-[0.9375rem]">
              {instagramUrl ? (
                <a href={instagramUrl} target="_blank" rel="noopener noreferrer" aria-label={`Instagram de ${v.store.name}`} className={`${textLink} min-w-11 justify-center`}>
                  <InstagramIcon size={20} className="shrink-0" />
                  <span className="max-sm:hidden">Instagram</span>
                </a>
              ) : null}
              {phoneUrl ? (
                <a href={phoneUrl} className={textLink}>
                  <Phone size={18} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
                  Ligar
                </a>
              ) : null}
            </nav>
          </header>

          <section className={`${FRAME} pt-6 lg:pt-8`}>
            <h1 className="showroom-name">
              <span className="block overflow-hidden pb-[0.12em] lg:inline-block">
                <span className="rise">{v.brand}</span>
              </span>{" "}
              <span className="block overflow-hidden pb-[0.12em] lg:inline-block">
                <span className="rise [animation-delay:90ms]">{v.model}</span>
              </span>
            </h1>
            <div className="lift mt-3 flex flex-col gap-5 lg:mt-4 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
              <p className="max-w-[44rem] text-[1.125rem] leading-[1.45] lg:text-[1.375rem]">
                {summary}, {situation} {v.store.name}.
              </p>
              <div className="flex shrink-0 items-center gap-8">
                {price ? (
                  <p className="num text-[1.625rem] font-medium leading-none tracking-[-0.02em] max-lg:hidden">
                    <span className="sr-only">Preço: </span>
                    {price}
                  </p>
                ) : null}
                {sold ? (
                  genericWa ? (
                    <WhatsAppLink href={genericWa} slug={v.slug} track={!v.preview} className={whiteButton}>
                      <MessageCircle size={18} strokeWidth={1.5} aria-hidden="true" />
                      Ver outros veículos da loja
                    </WhatsAppLink>
                  ) : null
                ) : vehicleWa ? (
                  <WhatsAppLink href={vehicleWa} slug={v.slug} track={!v.preview} className={`${whiteButton} max-lg:hidden`}>
                    <MessageCircle size={18} strokeWidth={1.5} aria-hidden="true" />
                    Falar no WhatsApp
                  </WhatsAppLink>
                ) : phoneUrl ? (
                  <a href={phoneUrl} className={`${whiteButton} max-lg:hidden`}>
                    <Phone size={18} strokeWidth={1.5} aria-hidden="true" />
                    Ligar para a loja
                  </a>
                ) : null}
              </div>
            </div>
          </section>

          {hasStage ? (
            <CarModelViewer title={fullTitle(v)} frames={frames} models={v.models_3d ?? { exterior: null, interior: null }} />
          ) : (
            <Gallery images={v.images} title={fullTitle(v)} />
          )}
        </div>

        {specs.length > 0 || v.other_details ? (
          <section className={`${FRAME} grid gap-12 py-20 lg:grid-cols-[5fr_7fr] lg:gap-16 lg:py-32`}>
            <div className="flex flex-col gap-12 lg:justify-between lg:gap-20">
              <h2 className="showroom-h2 overflow-hidden pb-[0.12em]">
                <span className="view-rise">Ficha técnica</span>
              </h2>
              {figures.length > 0 ? (
                <ul className={launch !== null ? "flex flex-wrap gap-x-10 gap-y-8" : "flex flex-col gap-8 lg:gap-12"}>
                  {figures.map((r) => {
                    const [n, unit] = r.value.split(" ");
                    return (
                      <li key={r.label} className="view-lift">
                        <p className={`num font-brand ${launch !== null ? "text-[clamp(2.75rem,4.2vw,5rem)]" : "text-[clamp(4rem,2.4rem+7vw,8.5rem)]"} font-medium leading-[.86] tracking-[-0.045em]`} style={wide}>
                          {n}
                          <span className="ml-[0.16em] text-[0.32em] tracking-[-0.02em]">{unit}</span>
                        </p>
                        <p className="mt-3">{r.label === "Potência" ? "de potência" : "de torque"}</p>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
              {launch !== null ? <Launch seconds={launch} /> : null}
            </div>
            <div className="lg:pt-3">
              {rows.length > 0 ? (
                <table className="w-full text-left">
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.label} className="view-lift border-b border-white/15">{/* taste-skill-ignore: linha de tabela de verdade */}
                        <th scope="row" className="w-[42%] py-4 pr-4 align-baseline font-normal text-[#b4b4b0]">
                          {r.label}
                        </th>
                        <td className="num break-words py-4 align-baseline text-[1.125rem] lg:text-[1.375rem]">{r.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : null}
              {v.other_details ? <p className="view-lift mt-10 max-w-[40rem] whitespace-pre-line">{v.other_details}</p> : null}
            </div>
          </section>
        ) : null}

        {hasAbout ? (
          <section className="bg-[var(--stage)]">
            <div className={`${FRAME} grid gap-10 py-20 lg:grid-cols-[7fr_5fr] lg:gap-16 lg:py-32`}>
              <div>
                <h2 className="showroom-h2 overflow-hidden pb-[0.12em]">
                  <span className="view-rise">Sobre este carro</span>
                </h2>
                {v.highlights.length > 0 && v.description ? <Highlights items={v.highlights} /> : null}
              </div>
              {v.description ? (
                <p className="view-shift max-w-[38rem] self-end whitespace-pre-line text-[1.125rem] leading-[1.6]">{v.description}</p>
              ) : (
                <Highlights items={v.highlights} />
              )}
            </div>
          </section>
        ) : null}

        {!sold ? (
          <section id="contato" className="bg-[#e8e9ea] text-black [color-scheme:light]">
            <div className={`${FRAME} grid gap-10 py-20 lg:grid-cols-[5fr_7fr] lg:gap-16 lg:py-32`}>
              <div className="flex flex-col items-start justify-between gap-8">
                <div>
                  <h2 className="showroom-h2 overflow-hidden pb-[0.12em]">
                    <span className="view-rise">Fale com a loja</span>
                  </h2>
                  <p className="view-shift mt-5 max-w-[28rem] text-[1.125rem] leading-[1.5] lg:text-[1.375rem]">
                    Peça mais informações ou marque uma visita. A {v.store.name} responde no telefone que você informar.
                  </p>
                </div>
                {vehicleWa ? (
                  <WhatsAppLink href={vehicleWa} slug={v.slug} track={!v.preview} className={`${blackButton} max-lg:hidden`}>
                    <MessageCircle size={18} strokeWidth={1.5} aria-hidden="true" />
                    Prefiro o WhatsApp
                  </WhatsAppLink>
                ) : null}
              </div>
              <ContactSection slug={v.slug} store={v.store.name} preview={v.preview} />
            </div>
          </section>
        ) : null}

        <section className={`${FRAME} pb-10 pt-20 lg:pt-32`}>
          <h2 className="showroom-store overflow-hidden pb-[0.14em]">
            <span className="view-rise">{v.store.name}</span>
          </h2>
          <div className="mt-8 grid gap-8 lg:mt-12 lg:grid-cols-[5fr_7fr] lg:gap-16">
            <p className="view-shift max-w-[34rem] whitespace-pre-line text-[1.125rem] leading-[1.6]">
              {v.store.description || `Venha conhecer o ${heading} de perto.`}
            </p>
            <ul className="view-shift flex flex-col items-start gap-2 text-[1.125rem] lg:text-[1.375rem]">
              {v.store.address && mapsUrl ? (
                <li>
                  <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className={textLink} aria-label={`Abrir endereço da ${v.store.name} no Google Maps`}>
                    <MapPin size={20} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
                    {v.store.address}
                  </a>
                </li>
              ) : null}
              {v.store.phone ? (
                <li>
                  <a href={phoneUrl!} className={`${textLink} num`} aria-label={`Ligar para ${v.store.name}`}>
                    <Phone size={20} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
                    {formatStorePhone(v.store.phone)}
                  </a>
                </li>
              ) : null}
              {instagramUrl ? (
                <li>
                  <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className={textLink} aria-label={`Abrir Instagram de ${v.store.name}`}>
                    <InstagramIcon size={20} className="shrink-0" />
                    {v.store.instagram!.replace(/^@/, "")}
                  </a>
                </li>
              ) : null}
            </ul>
          </div>
          <footer className="mt-16 text-[0.875rem] text-[#b4b4b0] lg:mt-24">Showroom digital por {BRAND.name}</footer>
        </section>
      </main>

      {!sold && (wa || phoneUrl) ? (
        <div className="fixed inset-x-0 bottom-0 z-40 bg-black px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              {price ? (
                <p className="num truncate text-[1.1875rem] font-medium leading-tight">{price}</p>
              ) : (
                <p className="truncate text-[0.9375rem] leading-tight">{heading}</p>
              )}
              <a href="#contato" className="inline-flex min-h-9 items-center text-[0.875rem] underline underline-offset-4">
                Agendar visita
              </a>
            </div>
            {vehicleWa ? (
              <WhatsAppLink href={vehicleWa} slug={v.slug} track={!v.preview} className={`${whiteButton} px-6`}>
                <MessageCircle size={18} strokeWidth={1.5} aria-hidden="true" />
                WhatsApp
              </WhatsAppLink>
            ) : (
              <a href={phoneUrl!} className={`${whiteButton} px-6`}>
                <Phone size={18} strokeWidth={1.5} aria-hidden="true" />
                Ligar
              </a>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Highlights({ items }: { items: string[] }) {
  return (
    <ul className="mt-8 flex flex-col gap-3 lg:mt-12">
      {items.map((h) => (
        <li key={h} className="view-lift text-[1.375rem] font-medium leading-[1.3] lg:text-[1.75rem]">
          {h}
        </li>
      ))}
    </ul>
  );
}
