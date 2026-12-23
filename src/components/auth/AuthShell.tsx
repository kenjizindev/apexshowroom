import Link from "next/link";
import { Wordmark } from "@/components/ui/Wordmark";

export function AuthShell({
  title,
  subtitle,
  footer,
  children,
}: {
  title: string;
  subtitle?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-svh flex-col bg-ground">
      <header className="px-6 py-6 lg:px-12">
        <Link href="/entrar" aria-label="Início" className="inline-flex">
          <Wordmark />
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-[26rem] flex-1 flex-col justify-center px-6 pb-24">
        <h1 className="font-brand text-[1.5rem] font-semibold leading-[1.25]" style={{ fontStretch: "108%" }}>
          {title}
        </h1>
        {subtitle ? <p className="mt-2 text-muted">{subtitle}</p> : null}
        <div className="mt-8">{children}</div>
        {footer ? <div className="mt-8 text-[0.875rem] text-muted">{footer}</div> : null}
      </main>
    </div>
  );
}
