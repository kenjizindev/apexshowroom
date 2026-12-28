import Link from "next/link";

interface Props {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
  className?: string;
}

/** Uma forma de botão em todo o produto: pílula. O primário é invertido (branco com texto preto). */
export function ButtonLink({ href, children, variant = "primary", className = "" }: Props) {
  const base = "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full text-[0.8125rem] font-medium transition-colors duration-150";
  const styles =
    variant === "primary"
      ? "h-9 max-lg:h-11 bg-primary px-4 text-primary-ink hover:bg-white/85"
      : "h-8 max-lg:h-11 border border-control px-3.5 text-ink hover:bg-raised";
  return (
    <Link href={href} className={`${base} ${styles} ${className}`}>
      {children}
    </Link>
  );
}
