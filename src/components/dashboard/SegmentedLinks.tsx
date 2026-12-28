import Link from "next/link";

interface Option {
  label: string;
  href: string;
  active: boolean;
}

/** Controle segmentado feito de links: o estado fica na URL e funciona sem JavaScript. */
export function SegmentedLinks({ options, label }: { options: Option[]; label: string }) {
  return (
    <nav aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-full bg-surface p-0.5 [scrollbar-width:none]">
      {options.map((o) => (
        <Link
          key={o.href}
          href={o.href}
          aria-current={o.active ? "true" : undefined}
          scroll={false}
          className={`inline-flex h-8 max-lg:h-11 shrink-0 items-center whitespace-nowrap rounded-full px-3.5 text-[0.8125rem] font-medium transition-colors duration-150 ${
            o.active ? "bg-raised text-white" : "text-muted hover:text-white"
          }`}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}
