// Indicador tipo "tarjetas amarillas/rojas": 3 casillas
export default function Strikes({ strikes = 0, oscuro = false }) {
  return (
    <div className="flex items-center gap-2" title={`${strikes} de 3 strikes`}>
      <span className={`text-[11px] font-semibold uppercase tracking-wider ${oscuro ? 'text-canvas/45' : 'text-stone-400'}`}>
        Strikes
      </span>
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`h-3.5 w-2.5 rounded-[3px] transition-colors duration-200 ${
              i < strikes
                ? strikes >= 3
                  ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]'
                  : 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.45)]'
                : oscuro
                  ? 'bg-white/[0.12]'
                  : 'bg-line'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
