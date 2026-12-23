import Link from "next/link";

interface Option {
  label: string;
  href: string;
  active: boolean;
}

/** Controle segmentado feito de links: o estado fica na URL e funciona sem JavaScript. */
export function SegmentedLinks({ options, label }: { options: Option[]; label: string }) {
  return (
    <nav aria-label={label} className="inline-flex rounded-full bg-surface p-0.5">
      {options.map((o) => (
        <Link
          key={o.href}
          href={o.href}
          aria-current={o.active ? "true" : undefined}
          scroll={false}
          className={`inline-flex h-8 items-center rounded-full px-3.5 text-[0.8125rem] font-medium transition-colors duration-150 ${
            o.active ? "bg-raised text-white" : "text-muted hover:text-white"
          }`}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}
