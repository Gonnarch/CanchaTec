import Logo from './Logo';

export default function AuthLayout({ titulo, subtitulo, children }) {
  return (
    <div className="grid flex-1 lg:grid-cols-[1.1fr_1fr]">
      {/* Panel de marca */}
      <aside className="relative hidden overflow-hidden bg-pitch-950 p-14 text-canvas lg:flex lg:flex-col lg:justify-between">
        <div className="pitch-lines absolute inset-0" />
        <div className="grain pointer-events-none absolute inset-0" />
        <div className="absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-volt-400/15 blur-[100px]" />
        <div className="absolute -bottom-48 right-0 h-[26rem] w-[26rem] rounded-full bg-pitch-500/25 blur-[110px]" />

        {/* Dibujo de cancha en línea fina */}
        <svg
          className="pointer-events-none absolute -right-28 top-1/2 h-[600px] w-[600px] -translate-y-1/2 text-volt-300/[0.09]"
          viewBox="0 0 200 200"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.8"
        >
          <rect x="10" y="20" width="180" height="160" rx="4" />
          <line x1="100" y1="20" x2="100" y2="180" />
          <circle cx="100" cy="100" r="26" />
          <circle cx="100" cy="100" r="1.6" fill="currentColor" />
          <rect x="10" y="62" width="28" height="76" />
          <rect x="10" y="82" width="10" height="36" />
          <rect x="162" y="62" width="28" height="76" />
          <rect x="180" y="82" width="10" height="36" />
        </svg>

        <div className="relative">
          <Logo />
        </div>

        <div className="relative">
          <p className="mb-6 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-volt-300/80">
            <span className="h-px w-8 bg-volt-400/60" /> Polideportivo Tecsup
          </p>
          <h1 className="font-display text-[64px] font-light leading-[0.98]">
            Tu cancha,
            <br />
            <span className="italic text-volt-400">a tu hora.</span>
          </h1>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-canvas/60">
            Dos canchas sintéticas y una losa deportiva. Mira qué turnos están libres, reserva en segundos y juega
            tranquilo.
          </p>

          <dl className="mt-12 grid max-w-md grid-cols-3 divide-x divide-white/10 border-y border-white/10">
            {[
              { t: '10–20 h', s: 'Lunes a sábado' },
              { t: '1 turno', s: 'por día' },
              { t: '3 strikes', s: 'y bloqueo' },
            ].map(({ t, s }) => (
              <div key={t} className="px-5 py-5 first:pl-0">
                <dt className="font-display text-2xl font-normal text-canvas">{t}</dt>
                <dd className="mt-1 text-xs text-canvas/45">{s}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="relative text-xs tracking-wide text-canvas/35">Solo estudiantes con correo @tecsup.edu.pe</p>
      </aside>

      {/* Formulario */}
      <section className="flex flex-col">
        <div className="relative overflow-hidden bg-pitch-950 px-6 py-5 lg:hidden">
          <div className="pitch-lines absolute inset-0" />
          <div className="relative">
            <Logo />
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center p-6 sm:p-12">
          <div className="w-full max-w-sm animate-fade-up">
            <h2 className="font-display text-[40px] font-light leading-tight text-ink">{titulo}</h2>
            <p className="mb-9 mt-2 text-sm leading-relaxed text-stone-500">{subtitulo}</p>
            {children}
          </div>
        </div>
      </section>
    </div>
  );
}
