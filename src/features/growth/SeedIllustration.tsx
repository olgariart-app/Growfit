/** Semillero vacío. Es una ilustración: la planta 3D llega en la fase 4. */
export function SeedIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 200" className={className} role="img" aria-label="Base de cultivo con una semilla">
      <defs>
        <linearGradient id="seed-rim" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ec6a2a" />
          <stop offset="0.35" stopColor="#ff9a5c" />
          <stop offset="1" stopColor="#c2440f" />
        </linearGradient>
        <linearGradient id="seed-lip" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#ffc29a" />
          <stop offset="1" stopColor="#f27a3a" />
        </linearGradient>
        <radialGradient id="seed-soil" cx="0.4" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#8a5a38" />
          <stop offset="1" stopColor="#43260f" />
        </radialGradient>
        <radialGradient id="seed-mound" cx="0.4" cy="0.15" r="0.95">
          <stop offset="0" stopColor="#a87046" />
          <stop offset="1" stopColor="#57331a" />
        </radialGradient>
        <linearGradient id="seed-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff0c2" />
          <stop offset="1" stopColor="#e0a02e" />
        </linearGradient>
        <filter id="seed-blur" x="-30%" y="-80%" width="160%" height="260%">
          <feGaussianBlur stdDeviation="11" />
        </filter>
      </defs>
      <ellipse cx="160" cy="165" rx="112" ry="19" fill="#28342d" opacity="0.3" filter="url(#seed-blur)" />
      <path d="M44 110c0 6 1 17 5 23 11 18 55 31 111 31s100-13 111-31c4-6 5-17 5-23Z" fill="url(#seed-rim)" />
      <ellipse cx="160" cy="110" rx="116" ry="40" fill="url(#seed-lip)" />
      <ellipse cx="160" cy="111" rx="103" ry="33" fill="#8f3510" />
      <ellipse cx="160" cy="114" rx="101" ry="30" fill="url(#seed-soil)" />
      <path d="M112 116c6-20 27-32 48-32s43 12 49 32c1 6-20 11-49 11s-49-5-48-11Z" fill="url(#seed-mound)" />
      <g fill="#c2a78f" opacity="0.6">
        <ellipse cx="92" cy="106" rx="4" ry="2.2" />
        <ellipse cx="104" cy="127" rx="3" ry="1.7" />
        <ellipse cx="226" cy="104" rx="3.4" ry="1.9" />
        <ellipse cx="218" cy="126" rx="4.2" ry="2.3" />
        <ellipse cx="139" cy="133" rx="2.6" ry="1.5" />
      </g>
      <ellipse cx="162" cy="92" rx="17" ry="5" fill="#3f2f22" opacity="0.6" />
      <path d="M147 86c-1-12 7-23 17-25 9 6 14 17 11 28-6 7-25 6-28-3Z" fill="url(#seed-body)" />
      <path d="M155 81c0-6 3-11 7-14" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}
