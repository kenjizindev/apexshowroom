import type { Metadata } from "next";
import { LogoUploader } from "./LogoUploader";
import { SettingsForm } from "./SettingsForm";
import { Panel } from "@/components/ui/Panel";
import { requireAdminContext } from "@/lib/auth/context";

export const metadata: Metadata = { title: "Configurações" };

/** Mostra o número como a pessoa digita: tira o 55 do início. */
const display = (digits: string | null) => (digits && digits.startsWith("55") && digits.length >= 12 ? digits.slice(2) : (digits ?? ""));

export default async function ConfiguracoesPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const { membership } = await requireAdminContext();
  const o = membership.org;
  return (
    <div className="max-w-[40rem]">
      <h1 className="font-brand text-title font-semibold" style={{ fontStretch: "108%" }}>
        Configurações da loja
      </h1>
      <p className="mt-1 text-muted">Estes dados aparecem nas páginas públicas dos seus veículos.</p>
      {erro ? (
        <p role="alert" className="mt-4 rounded-xl bg-surface px-4 py-3 text-[0.875rem] text-negative">
          {erro}
        </p>
      ) : null}
      <Panel title="Logotipo" className="mt-6">
        <LogoUploader logoPath={o.logo_path} />
      </Panel>
      <div className="mt-4 rounded-2xl bg-surface p-5 sm:p-6">
        <SettingsForm
          initial={{
            name: o.name,
            phone: display(o.phone),
            whatsapp: display(o.whatsapp),
            address: o.address ?? "",
            instagram: o.instagram ?? "",
            description: o.description ?? "",
            brandColor: o.brand_color,
          }}
        />
      </div>
    </div>
  );
}
