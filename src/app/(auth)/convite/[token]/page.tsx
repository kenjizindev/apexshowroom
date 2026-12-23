import type { Metadata } from "next";
import Link from "next/link";
import { InviteSignUpForm } from "./InviteSignUpForm";
import { acceptInvitationAction, signOutAction } from "../../actions";
import { AuthShell } from "@/components/auth/AuthShell";
import { getAppContext } from "@/lib/auth/context";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Convite", robots: { index: false, follow: false } };

const ROLE_LABEL = { admin: "administrador", staff: "funcionário" } as const;

const buttonClass =
  "inline-flex h-11 w-full items-center justify-center rounded-full bg-primary px-5 text-[0.875rem] font-medium text-primary-ink transition-colors duration-150 hover:bg-white/85";

export default async function ConvitePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ erro?: string }>;
}) {
  const { token } = await params;
  const { erro } = await searchParams;

  const supabase = await createClient();
  const { data } = await supabase.rpc("invitation_preview", { p_token: token });
  const invite = (data as { organization_name: string; email: string; role: "admin" | "staff" }[] | null)?.[0];

  if (!invite) {
    return (
      <AuthShell
        title="Convite indisponível"
        subtitle="Este convite não existe, expirou ou já foi usado. Peça um novo link ao administrador da loja."
        footer={
          <Link href="/entrar" className="text-white underline underline-offset-4">
            Ir para entrar
          </Link>
        }
      >
        <span />
      </AuthShell>
    );
  }

  const ctx = await getAppContext();
  const title = `Entre na equipe da ${invite.organization_name}`;
  const subtitle = `Você foi convidado como ${ROLE_LABEL[invite.role]}.`;
  const errorBox = erro ? (
    <p role="alert" className="mb-4 rounded-xl bg-surface px-4 py-3 text-[0.875rem] text-negative">
      {erro}
    </p>
  ) : null;

  // Já logado com o e-mail do convite: um clique para aceitar.
  if (ctx && ctx.user.email.toLowerCase() === invite.email && !ctx.membership) {
    return (
      <AuthShell title={title} subtitle={subtitle}>
        {errorBox}
        <form action={acceptInvitationAction.bind(null, token)}>
          <button type="submit" className={buttonClass}>
            Aceitar convite
          </button>
        </form>
      </AuthShell>
    );
  }

  // Logado, mas com outro e-mail ou já em uma loja.
  if (ctx) {
    return (
      <AuthShell
        title="Este convite não é para esta conta"
        subtitle={
          ctx.membership
            ? "Sua conta já pertence a uma loja. Um e-mail só pode estar em uma loja."
            : `Você está conectado como ${ctx.user.email}, mas o convite foi enviado para outro e-mail. Saia e entre com o e-mail convidado.`
        }
      >
        <form action={signOutAction}>
          <button type="submit" className={buttonClass}>
            Sair desta conta
          </button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={title}
      subtitle={subtitle}
      footer={
        <>
          Já tem conta com {invite.email}?{" "}
          <Link href={`/entrar?next=${encodeURIComponent(`/convite/${token}`)}`} className="text-white underline underline-offset-4">
            Entrar
          </Link>
        </>
      }
    >
      <InviteSignUpForm token={token} email={invite.email} />
    </AuthShell>
  );
}
