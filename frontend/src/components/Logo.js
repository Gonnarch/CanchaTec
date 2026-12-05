// Isotipo: media cancha con círculo central, sobre pastilla palta
export default function Logo({ claro = true, conTexto = true }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-[11px] bg-volt-400 shadow-[0_1px_0_rgba(255,255,255,0.5)_inset,0_6px_16px_-8px_rgba(169,193,88,0.9)]">
        <svg viewBox="0 0 36 36" className="h-9 w-9 text-pitch-950" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="7.5" y="9.5" width="21" height="17" rx="2.5" />
          <line x1="18" y1="9.5" x2="18" y2="26.5" />
          <circle cx="18" cy="18" r="3.4" />
          <circle cx="18" cy="18" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      </span>
      {conTexto && (
        <span className={`font-display text-[19px] font-semibold leading-none ${claro ? 'text-canvas' : 'text-ink'}`}>
          Cancha<span className={`italic font-normal ${claro ? 'text-volt-400' : 'text-pitch-600'}`}>Tec</span>
        </span>
      )}
    </span>
  );
}
