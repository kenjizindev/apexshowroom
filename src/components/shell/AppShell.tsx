"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { signOutAction } from "@/app/(auth)/actions";
import { Wordmark } from "@/components/ui/Wordmark";
import { formatInt } from "@/lib/format";
import { NAV_GROUPS } from "./nav";
import { ApexHelpChat } from "./ApexHelpChat";

export interface Account {
  storeName: string;
  userName: string;
  role: "admin" | "staff";
}

export interface PlanUsage {
  planLabel: string;
  vehiclesUsed: number;
  vehicleLimit: number;
}

function NavBody({ usage, account }: { usage: PlanUsage; account: Account }) {
  const pathname = usePathname();
  const ratio = usage.vehicleLimit > 0 ? Math.min(usage.vehiclesUsed / usage.vehicleLimit, 1) : 0;

  return (
    <div className="flex h-full flex-col px-3 py-4">
      <div className="px-2 pb-2">
        <Wordmark />
        <p className="mt-3 truncate text-[0.875rem] text-ink" title={account.storeName}>
          {account.storeName}
        </p>
      </div>
      <nav aria-label="Principal" className="flex flex-col">
        {NAV_GROUPS.filter((g) => g.items.some((i) => !i.adminOnly || account.role === "admin")).map((group) => (
          <div key={group.label}>
            <p className="mx-2 mb-1.5 mt-5 text-small text-faint">{group.label}</p>
            <ul className="flex flex-col gap-0.5">
              {group.items.filter((item) => !item.adminOnly || account.role === "admin").map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || (item.href !== "/painel" && pathname.startsWith(`${item.href}/`));
                const row = "flex h-11 items-center lg:h-8 gap-2.5 rounded-lg px-2";
                if (!item.ready) {
                  return (
                    <li key={item.href}>
                      <span aria-disabled="true" className={`${row} text-faint`}>
                        <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
                        <span className="flex-1">{item.label}</span>
                        <span className="text-small">em breve</span>
                      </span>
                    </li>
                  );
                }
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`${row} transition-colors duration-150 ${active ? "bg-surface text-white" : "text-[#bbb] hover:text-white"}`}
                    >
                      <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-auto px-2 pt-6">
        <div className="flex items-baseline justify-between text-small">
          <span className="text-faint">{usage.planLabel}</span>
        </div>
        <p className="num mt-1 text-[0.8125rem] text-ink">
          {formatInt(usage.vehiclesUsed)} de {formatInt(usage.vehicleLimit)} veículos
        </p>
        <div
          className="mt-2 h-1 overflow-hidden rounded-full bg-raised"
          role="progressbar"
          aria-label="Veículos usados no plano"
          aria-valuemin={0}
          aria-valuemax={usage.vehicleLimit}
          aria-valuenow={usage.vehiclesUsed}
        >
          <div className="h-full rounded-full bg-accent" style={{ width: `${ratio * 100}%` }} />
        </div>
        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[0.875rem] text-ink">{account.userName}</p>
            <p className="text-small text-faint">{account.role === "admin" ? "Administrador" : "Funcionário"}</p>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              className="h-8 max-lg:h-11 rounded-full px-3 text-[0.8125rem] text-muted transition-colors duration-150 hover:bg-raised hover:text-white"
            >
              Sair
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ usage, account, children }: { usage: PlanUsage; account: Account; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[14.5rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-svh border-r border-line lg:block">
        <NavBody usage={usage} account={account} />
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-ground px-4 lg:hidden">
        <Wordmark />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir menu"
          className="grid size-11 place-items-center rounded-full text-ink hover:bg-raised"
        >
          <Menu size={20} strokeWidth={1.5} />
        </button>
      </header>

      {open ? (
        <div className="fixed inset-0 z-40 flex flex-col bg-ground lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="flex h-14 items-center justify-end border-b border-line px-4">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar menu"
              className="grid size-11 place-items-center rounded-full text-ink hover:bg-raised"
            >
              <X size={20} strokeWidth={1.5} />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <NavBody usage={usage} account={account} />
          </div>
        </div>
      ) : null}

      <main className="min-w-0 px-4 pb-28 pt-6 lg:px-7 lg:pb-12 lg:pt-8">{children}</main>
      <ApexHelpChat />
    </div>
  );
}
