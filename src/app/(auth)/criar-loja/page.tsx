import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StoreForm } from "./StoreForm";
import { signOutAction } from "../actions";
import { AuthShell } from "@/components/auth/AuthShell";
import { getAppContext } from "@/lib/auth/context";

export const metadata: Metadata = { title: "Criar loja" };

export default async function CriarLojaPage() {
  const ctx = await getAppContext();
  if (!ctx) redirect("/entrar");
  if (ctx.membership) redirect("/painel");
  return (
    <AuthShell
      title="Crie a sua loja"
      subtitle="Sua conta ainda não está ligada a nenhuma loja."
      footer={
        <form action={signOutAction}>
          <button type="submit" className="text-white underline underline-offset-4">
            Sair desta conta ({ctx.user.email})
          </button>
        </form>
      }
    >
      <StoreForm defaultName={ctx.user.name ?? ""} />
    </AuthShell>
  );
}
