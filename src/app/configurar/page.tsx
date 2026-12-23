import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";

export const metadata: Metadata = { title: "Configurar o Supabase", robots: { index: false } };

export default function ConfigurarPage() {
  return (
    <AuthShell title="Falta ligar o Supabase" subtitle="O painel precisa das chaves do seu projeto Supabase para funcionar.">
      <ol className="flex flex-col gap-4 text-[0.875rem] leading-[1.5] text-muted">
        <li>
          1. Copie o arquivo <code className="text-ink">.env.example</code> para <code className="text-ink">.env.local</code>.
        </li>
        <li>
          2. No Supabase, abra seu projeto e copie a <span className="text-ink">Project URL</span> e a chave{" "}
          <span className="text-ink">publishable</span> para esse arquivo.
        </li>
        <li>
          3. Rode as sete migrations da pasta <code className="text-ink">supabase/migrations</code> no SQL Editor, na ordem.
        </li>
        <li>
          4. Pare o servidor (Ctrl+C), rode <code className="text-ink">npm run dev</code> de novo e abra{" "}
          <code className="text-ink">/painel</code>.
        </li>
      </ol>
    </AuthShell>
  );
}
