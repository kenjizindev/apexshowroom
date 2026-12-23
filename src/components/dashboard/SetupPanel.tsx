import Link from "next/link";
import { Panel } from "@/components/ui/Panel";
import type { SetupStep } from "@/lib/dashboard";

export function SetupPanel({ steps, isAdmin }: { steps: SetupStep[]; isAdmin: boolean }) {
  const done = steps.filter((s) => s.done).length;
  const ratio = steps.length ? done / steps.length : 0;

  return (
    <Panel title="Primeiros passos" outside meta={`${done} de ${steps.length}`}>
      <div
        className="h-1 overflow-hidden rounded-full bg-raised"
        role="progressbar"
        aria-label="Etapas concluídas"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={done}
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${ratio * 100}%` }} />
      </div>
      <ol className="mt-2">
        {steps.map((s, i) => (
          <li
            key={s.id}
            className={`flex min-h-[2.8125rem] items-center gap-3 ${i > 0 ? "border-t border-rule" : ""}`}
          >
            <span
              aria-hidden="true"
              className={`size-4 shrink-0 rounded-full border ${s.done ? "border-accent bg-accent" : "border-control"}`}
            />
            {!s.done && s.href && (isAdmin || s.id !== "store") ? (
              <Link href={s.href} className="text-ink underline-offset-4 transition-colors duration-150 hover:underline">
                {s.label}
              </Link>
            ) : (
              <span className={s.done ? "text-faint line-through" : "text-ink"}>{s.label}</span>
            )}
            <span className="sr-only">{s.done ? "concluído" : "pendente"}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
