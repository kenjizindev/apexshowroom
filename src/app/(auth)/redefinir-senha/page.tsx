import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResetForm } from "./ResetForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { getAppContext } from "@/lib/auth/context";

export const metadata: Metadata = { title: "Nova senha" };

export default async function RedefinirSenhaPage() {
  // Só chega aqui quem abriu o link do e-mail (a sessão de recuperação já está ativa).
  const ctx = await getAppContext();
  if (!ctx) redirect("/recuperar-senha");
  return (
    <AuthShell title="Crie uma nova senha" subtitle={`Conta: ${ctx.user.email}`}>
      <ResetForm />
    </AuthShell>
  );
}
