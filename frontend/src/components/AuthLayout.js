import { CalendarCheck2, Clock3, ShieldCheck } from 'lucide-react';
import Logo from './Logo';

export default function AuthLayout({ titulo, subtitulo, children }) {
  return (
    <div className="grid flex-1 lg:grid-cols-[1.05fr_1fr]">
      {/* Panel de marca */}
      <aside className="pitch-lines relative hidden overflow-hidden bg-pitch-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        {/* Dibujo de cancha */}
        <svg
          className="pointer-events-none absolute -right-24 top-1/2 h-[560px] w-[560px] -translate-y-1/2 text-white/[0.07]"
          viewBox="0 0 200 200"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        >
          <rect x="10" y="20" width="180" height="160" rx="6" />
          <line x1="100" y1="20" x2="100" y2="180" />
          <circle cx="100" cy="100" r="26" />
          <circle cx="100" cy="100" r="2" fill="currentColor" />
          <rect x="10" y="62" width="28" height="76" />
          <rect x="162" y="62" width="28" height="76" />
        </svg>
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-volt-400/10 blur-3xl" />

        <Logo />

        <div className="relative">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-volt-400/30 bg-volt-400/10 px-3 py-1 text-xs font-medium text-volt-300">
            <span className="h-1.5 w-1.5 rounded-full bg-volt-400" /> Polideportivo Tecsup
          </span>
          <h1 className="font-display text-5xl font-bold leading-[1.05] tracking-tight">
            Tu cancha,
            <br />
            <span className="text-volt-400">a tu hora.</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-white/60">
            2 canchas sintéticas y 1 losa deportiva. Ve qué turnos están libres, reserva en segundos y que se respete tu
            horario.
          </p>

          <div className="mt-10 grid max-w-md grid-cols-3 gap-3">
            {[
              { icon: Clock3, t: '10 – 20 h', s: 'Lun a sáb' },
              { icon: CalendarCheck2, t: '1 turno', s: 'por día' },
              { icon: ShieldCheck, t: '3 strikes', s: 'y bloqueo' },
            ].map(({ icon: Icon, t, s }) => (
              <div key={t} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur">
                <Icon className="mb-3 h-5 w-5 text-volt-400" />
                <div className="font-display text-lg font-semibold">{t}</div>
                <div className="text-xs text-white/50">{s}</div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-white/40">Solo estudiantes con correo @tecsup.edu.pe</p>
      </aside>

      {/* Formulario */}
      <section className="flex flex-col">
        <div className="bg-pitch-950 px-6 py-5 lg:hidden">
          <Logo />
        </div>
        <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-sm animate-fade-up">
            <h2 className="font-display text-3xl font-bold tracking-tight text-ink">{titulo}</h2>
            <p className="mb-8 mt-2 text-sm text-slate-500">{subtitulo}</p>
            {children}
          </div>
        </div>
      </section>
    </div>
  );
}
