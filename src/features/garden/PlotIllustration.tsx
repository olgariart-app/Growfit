/** Parcela vacía en perspectiva isométrica. Es una ilustración: el jardín 3D llega en la fase 5. */
export function PlotIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 268" className={className} role="img" aria-label="Parcela de jardín vacía">
      <defs>
        <linearGradient id="plot-grass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a6e65c" />
          <stop offset="1" stopColor="#2fae52" />
        </linearGradient>
        <linearGradient id="plot-left" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c47a45" />
          <stop offset="1" stopColor="#9c5527" />
        </linearGradient>
        <linearGradient id="plot-right" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9a5428" />
          <stop offset="1" stopColor="#6f3714" />
        </linearGradient>
        <linearGradient id="plot-stone" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#f6f5f1" />
          <stop offset="1" stopColor="#b4b8b3" />
        </linearGradient>
        <radialGradient id="plot-light" cx="0.36" cy="0.3" r="0.62">
          <stop offset="0" stopColor="#fbffc9" stopOpacity="0.62" />
          <stop offset="1" stopColor="#fbffc9" stopOpacity="0" />
        </radialGradient>
        <filter id="plot-blur" x="-20%" y="-60%" width="140%" height="220%">
          <feGaussianBlur stdDeviation="13" />
        </filter>
        <clipPath id="plot-top">
          <path d="M186 21q14-8 28 0l152 83q15 8 0 16l-152 83q-14 8-28 0L34 120q-15-8 0-16Z" />
        </clipPath>
      </defs>

      <ellipse cx="200" cy="216" rx="146" ry="26" fill="#28342d" opacity="0.26" filter="url(#plot-blur)" />

      <path d="M26 112v28q0 5 8 10l152 83q7 4 14 4v-30Z" fill="url(#plot-left)" />
      <path d="M374 112v28q0 5-8 10l-152 83q-7 4-14 4v-30Z" fill="url(#plot-right)" />
      <g fill="#fff" opacity="0.13">
        <ellipse cx="78" cy="160" rx="8" ry="4" transform="rotate(28 78 160)" />
        <ellipse cx="132" cy="196" rx="6" ry="3.4" transform="rotate(28 132 196)" />
        <ellipse cx="268" cy="192" rx="7" ry="3.6" transform="rotate(-28 268 192)" />
        <ellipse cx="330" cy="152" rx="5" ry="3" transform="rotate(-28 330 152)" />
      </g>
      <path d="M26 112v9q0 5 8 10l152 83q7 4 14 4v-14Z" fill="#36a84e" />
      <path d="M374 112v9q0 5-8 10l-152 83q-7 4-14 4v-14Z" fill="#1f8a42" />

      <g clipPath="url(#plot-top)">
        <rect width="400" height="220" fill="url(#plot-grass)" />
        <path d="M-10 128C70 84 118 128 190 110s118-62 240-22v140H-10Z" fill="#1c9a48" opacity="0.16" />
        <rect width="400" height="220" fill="url(#plot-light)" />

        {/* Losas del sendero, a la espera de lo que venga. */}
        <g fill="#1b7a3a" opacity="0.4">
          <ellipse cx="128" cy="154" rx="19" ry="9.5" />
          <ellipse cx="163" cy="134" rx="18" ry="9" />
          <ellipse cx="203" cy="121" rx="19" ry="9" />
          <ellipse cx="243" cy="106" rx="17" ry="8.5" />
          <ellipse cx="276" cy="86" rx="17" ry="8" />
        </g>
        <g fill="url(#plot-stone)">
          <ellipse cx="127" cy="151" rx="19" ry="9.5" />
          <ellipse cx="162" cy="131" rx="18" ry="9" />
          <ellipse cx="202" cy="118" rx="19" ry="9" />
          <ellipse cx="242" cy="103" rx="17" ry="8.5" />
          <ellipse cx="275" cy="83" rx="17" ry="8" />
        </g>

        <g fill="none" stroke="#0f7a38" strokeWidth="1.7" strokeLinecap="round" opacity="0.75">
          <path d="M96 105q-1-7-5-10M98 105q0-9 1-13M100 105q2-6 5-8" />
          <path d="M214 60q-1-6-4-9M216 60q0-8 1-11M218 60q2-5 5-7" />
          <path d="M306 124q-1-7-5-10M308 124q0-9 1-13M310 124q2-6 5-8" />
          <path d="M206 172q-1-6-4-9M208 172q0-8 1-11M210 172q2-5 5-7" />
        </g>
      </g>
      <path
        d="M34 104l152-83q14-8 28 0l152 83"
        fill="none"
        stroke="#f0ffd0"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.75"
      />

      <ellipse cx="315" cy="103" rx="17" ry="6" fill="#0c5a2a" opacity="0.32" />
      <path d="M298 100c0-10 6-17 14-18 10-1 18 7 19 16 0 6-33 9-33 2Z" fill="url(#plot-stone)" />
      <path d="M291 104c0-6 4-9 9-9s9 4 9 8-18 6-18 1Z" fill="url(#plot-stone)" />
    </svg>
  )
}
