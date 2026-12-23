/**
 * Cupê ilustrado e genérico (sem marca nem modelo real), só para a página /demo.
 * Carros reais da loja são sempre mostrados com as fotos reais enviadas por ela.
 * `view` recorta o desenho (por exemplo, só a frente) para reaproveitá-lo como detalhe.
 */
export function CarIllustration({
  paint,
  className = "",
  view = "0 0 820 300",
}: {
  paint: string;
  className?: string;
  view?: string;
}) {
  const body =
    "M70 232 C64 208 76 190 112 182 L214 172 C262 140 336 112 420 112 C486 112 548 134 600 160 L706 184 C738 190 750 208 746 230 L636 232 A51 51 0 0 0 534 232 L266 232 A51 51 0 0 0 164 232 Z";
  const spokes = [0, 72, 144, 216, 288];

  return (
    <svg
      viewBox={view}
      role="img"
      aria-label="Cupê esportivo ilustrado de exemplo"
      className={className}
      style={{ ["--paint" as string]: paint }}
    >
      <defs>
        <clipPath id="car-body">
          <path d={body} />
        </clipPath>
      </defs>
      <ellipse cx="410" cy="279" rx="340" ry="7" fill="#0f0f0f" />
      <path className="paint" d={body} />
      <g clipPath="url(#car-body)">
        <rect x="60" y="200" width="700" height="60" fill="#000" opacity="0.3" />
      </g>
      <path d="M240 168 C282 142 340 126 408 126 C462 126 508 140 552 160 L240 168 Z" fill="#0a0a0b" />
      <path d="M404 126 L398 166" stroke="var(--paint)" strokeWidth="5" style={{ transition: "stroke 400ms" }} />
      <path d="M112 186 L214 176 L566 164 L704 188" stroke="#fff" strokeOpacity="0.22" strokeWidth="2" fill="none" />
      <path d="M724 194 L744 202 L744 210 L718 204 Z" fill="#f2f2ee" />
      <path d="M72 202 L90 196 L92 204 L74 210 Z" fill="#b3302f" />
      {[215, 585].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="232" r="45" fill="#080808" />
          <circle cx={cx} cy="232" r="31" fill="#1d1d1f" stroke="#3a3a3d" strokeWidth="2" />
          {spokes.map((a) => (
            <line
              key={a}
              x1={cx}
              y1="232"
              x2={cx}
              y2="206"
              stroke="#55555a"
              strokeWidth="4"
              strokeLinecap="round"
              transform={`rotate(${a} ${cx} 232)`}
            />
          ))}
          <circle cx={cx} cy="232" r="6" fill="#2a2a2c" />
        </g>
      ))}
    </svg>
  );
}
