import Logo from './Logo';
import FondoCancha from './FondoCancha';

export default function AuthLayout({ titulo, subtitulo, children }) {
  return (
    <div className="grid flex-1 lg:grid-cols-[1.1fr_1fr]">
      {/* Panel de marca */}
      <aside className="relative hidden overflow-hidden bg-pitch-950 p-14 text-canvas lg:flex lg:flex-col lg:justify-between">
        <FondoCancha overlay="auth" mostrarEtiqueta />
        <div className="pitch-lines absolute inset-0 opacity-40" />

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
        <div className="relative overflow-hidden bg-pitch-950 px-6 pb-8 pt-5 lg:hidden">
          <FondoCancha overlay="auth" />
          <div className="relative">
            <Logo />
            <p className="mt-10 font-display text-3xl font-light leading-tight text-canvas">
              Tu cancha, <span className="italic text-volt-400">a tu hora.</span>
            </p>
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
