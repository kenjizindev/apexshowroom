import Link from "next/link";
import { Wordmark } from "@/components/ui/Wordmark";
import { BRAND } from "@/config/brand";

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
    <div className="grid min-h-svh bg-ground lg:grid-cols-2">
      <div className="flex min-h-svh flex-col">
        <header className="px-6 py-6 lg:px-12">
          <Link href="/entrar" aria-label="Início" className="inline-flex">
            <Wordmark />
          </Link>
        </header>
        <main className="mx-auto flex w-full max-w-[26rem] flex-1 flex-col justify-center px-6 pb-24 lg:px-0">
          <h1 className="font-brand text-[2rem] font-medium leading-[1.1] tracking-[-0.025em]" style={{ fontStretch: "118%" }}>
            {title}
          </h1>
          {subtitle ? <p className="mt-3 text-[1rem] leading-[1.5] text-muted">{subtitle}</p> : null}
          <div className="mt-8">{children}</div>
          {footer ? <div className="mt-8 text-[0.875rem] text-muted">{footer}</div> : null}
        </main>
      </div>
      {/* A marca em tamanho de fachada: o vértice e a onda do NFC. */}
      <div className="sticky top-0 hidden h-svh flex-col justify-between overflow-hidden bg-accent p-12 text-black lg:flex">
        <svg viewBox="0 0 24 19" fill="none" aria-hidden="true" className="min-h-0 w-full flex-1">
          <path d="M3.5 16.5 12 1.5l8.5 15" stroke="currentColor" strokeWidth="2" />
          <path d="M8.2 16.6a5.4 5.4 0 0 1 7.6 0" stroke="currentColor" strokeWidth="2" />
        </svg>
        <p className="mt-12 max-w-[34rem] font-brand text-[clamp(1.5rem,2.3vw,2.25rem)] font-medium leading-[1.12] tracking-[-0.03em]" style={{ fontStretch: "118%" }}>
          {BRAND.tagline}
        </p>
      </div>
    </div>
  );
}
