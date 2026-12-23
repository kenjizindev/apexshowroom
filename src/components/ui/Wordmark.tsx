import { BRAND } from "@/config/brand";

/** Marca: um vértice (apex) com a onda do NFC por dentro. */
export function Monogram({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3.5 19.5 12 4l8.5 15.5" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8.2 19.6a5.4 5.4 0 0 1 7.6 0" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Monogram />
      <span
        className="whitespace-nowrap font-brand text-[0.875rem] font-semibold tracking-[0.02em] text-ink"
        style={{ fontStretch: "118%" }}
      >
        {BRAND.name}
      </span>
    </span>
  );
}
