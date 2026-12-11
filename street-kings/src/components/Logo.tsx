export default function Logo({ size = 40, mark = false }: { size?: number; mark?: boolean }) {
  return (
    <svg height={size} viewBox="0 0 96 80" fill="none" aria-label="Street Kings" role="img">
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#C084FC" /><stop offset="1" stopColor="#7C3AED" /></linearGradient>
        <filter id="gl"><feGaussianBlur stdDeviation="2.2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <g filter="url(#gl)">
        {/* corona affilata */}
        <path d="M8 44 L14 12 L32 30 L48 4 L64 30 L82 12 L88 44 Z" fill="url(#lg)" />
        <path d="M48 4 L54 30 L48 44 L42 30 Z" fill="#fff" opacity=".9" />
        {/* cerchione / pistone */}
        <circle cx="48" cy="60" r="15" stroke="url(#lg)" strokeWidth="4" />
        <circle cx="48" cy="60" r="4" fill="#fff" />
        {[0, 72, 144, 216, 288].map((a) => <line key={a} x1="48" y1="60" x2="48" y2="47" stroke="#fff" strokeWidth="2.5" transform={`rotate(${a} 48 60)`} />)}
        <path d="M6 66 H28 M68 66 H90" stroke="#A855F7" strokeWidth="3" strokeLinecap="round" />
      </g>
      {mark ? null : null}
    </svg>
  );
}
