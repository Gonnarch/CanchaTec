// Isotipo CanchaTec: cancha vista desde arriba cuyo círculo central es un reloj
// (cancha + hora reservada). Original, sin marcas de terceros.
export function Isotipo({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ct-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#dbe9a0" />
          <stop offset="1" stopColor="#a9c158" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="11" fill="url(#ct-bg)" />
      <rect x="1.5" y="1.5" width="37" height="37" rx="10.5" fill="none" stroke="#fff" strokeOpacity=".45" />
      {/* cancha */}
      <g fill="none" stroke="#0f1d0e" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <rect x="7" y="10" width="26" height="20" rx="2.5" />
        <path d="M7 15.5h3.5v9H7M33 15.5h-3.5v9H33" />
        <path d="M20 10v4.2M20 25.8V30" />
        {/* reloj en el círculo central */}
        <circle cx="20" cy="20" r="5.6" fill="#0f1d0e" />
      </g>
      <g stroke="#dbe9a0" strokeWidth="1.5" strokeLinecap="round">
        <path d="M20 20v-3.2M20 20l2.3 1.4" />
      </g>
      <circle cx="20" cy="20" r="0.9" fill="#dbe9a0" />
    </svg>
  );
}

export default function Logo({ claro = true, conTexto = true }) {
  return (
    <span className="group flex items-center gap-2.5">
      <span className="relative transition-transform duration-300 group-hover:-rotate-6">
        <Isotipo className="h-9 w-9 drop-shadow-[0_6px_14px_rgba(169,193,88,0.45)]" />
      </span>
      {conTexto && (
        <span className="flex flex-col leading-none">
          <span className={`font-display text-[19px] font-semibold ${claro ? 'text-canvas' : 'text-ink'}`}>
            Cancha<span className={`italic font-normal ${claro ? 'text-volt-400' : 'text-pitch-600'}`}>Tec</span>
          </span>
          <span className={`mt-1 text-[9px] font-semibold uppercase tracking-[0.22em] ${claro ? 'text-canvas/45' : 'text-stone-400'}`}>
            Polideportivo
          </span>
        </span>
      )}
    </span>
  );
}
