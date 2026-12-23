import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "./ForgotForm";
import { AuthShell } from "@/components/auth/AuthShell";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function RecuperarSenhaPage() {
  return (
    <AuthShell
      title="Recuperar senha"
      subtitle="Enviamos um link para você criar uma nova senha."
      footer={
        <Link href="/entrar" className="text-white underline underline-offset-4">
          Voltar para entrar
        </Link>
      }
    >
      <ForgotForm />
    </AuthShell>
  );
}
