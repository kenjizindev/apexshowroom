import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./LoginForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { safeNext } from "@/lib/actions";

export const metadata: Metadata = { title: "Entrar" };

export default async function EntrarPage({ searchParams }: { searchParams: Promise<{ next?: string; erro?: string }> }) {
  const { next, erro } = await searchParams;
  return (
    <AuthShell
      title="Entrar"
      subtitle="Acesse o painel da sua loja."
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link href="/cadastrar" className="text-white underline underline-offset-4">
            Cadastre sua loja
          </Link>
        </>
      }
    >
      <LoginForm
        next={next ? safeNext(next) : undefined}
        notice={erro === "link" ? "Esse link expirou ou já foi usado. Entre com sua senha ou peça um novo link." : undefined}
      />
    </AuthShell>
  );
}
