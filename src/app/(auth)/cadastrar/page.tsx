import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "./SignUpForm";
import { AuthShell } from "@/components/auth/AuthShell";

export const metadata: Metadata = { title: "Cadastrar loja" };

export default function CadastrarPage() {
  return (
    <AuthShell
      title="Cadastre sua loja"
      subtitle="Você será o administrador e poderá convidar sua equipe depois."
      footer={
        <>
          Já tem conta?{" "}
          <Link href="/entrar" className="text-white underline underline-offset-4">
            Entrar
          </Link>
        </>
      }
    >
      <SignUpForm />
    </AuthShell>
  );
}
