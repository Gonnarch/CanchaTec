// Isotipo: media cancha con círculo central
export default function Logo({ claro = true, conTexto = true }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl bg-volt-400 shadow-[0_6px_16px_-6px_rgba(178,229,54,0.9)]">
        <svg viewBox="0 0 36 36" className="h-9 w-9 text-pitch-950" fill="none" stroke="currentColor" strokeWidth="2.2">
          <rect x="7" y="9" width="22" height="18" rx="2.5" />
          <line x1="18" y1="9" x2="18" y2="27" />
          <circle cx="18" cy="18" r="3.6" />
        </svg>
      </span>
      {conTexto && (
        <span className={`font-display text-[17px] font-bold tracking-tight ${claro ? 'text-white' : 'text-ink'}`}>
          Cancha<span className={claro ? 'text-volt-400' : 'text-pitch-600'}>Tec</span>
        </span>
      )}
    </span>
  );
}
