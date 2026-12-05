'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { CalendarDays, LayoutDashboard, LogOut, Ticket } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Strikes from './Strikes';
import Logo from './Logo';
import Notificaciones from './Notificaciones';

export default function Navbar() {
  const { usuario, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const links =
    usuario.rol === 'encargado'
      ? [
          { href: '/', label: 'Reservas', icon: CalendarDays },
          { href: '/admin', label: 'Panel encargado', icon: LayoutDashboard },
        ]
      : [
          { href: '/', label: 'Reservar', icon: CalendarDays },
          { href: '/mis-reservas', label: 'Mis reservas', icon: Ticket },
        ];

  const iniciales = usuario.nombre
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  function salir() {
    logout();
    router.replace('/login');
  }

  return (
    <>
      {/* Barra superior */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-pitch-950/95 text-canvas backdrop-blur-md supports-[backdrop-filter]:bg-pitch-950/85">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center gap-8 px-4 sm:px-6">
          <Link href="/" className="rounded-xl transition hover:opacity-90">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.03] p-1 md:flex">
            {links.map((l) => {
              const activo = pathname === l.href;
              const Icon = l.icon;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-medium transition duration-200 ${
                    activo ? 'bg-canvas text-pitch-950 shadow-sm' : 'text-canvas/60 hover:text-canvas'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${activo ? 'text-pitch-600' : ''}`} />
                  {l.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-3 sm:gap-4">
            {usuario.rol === 'estudiante' && (
              <div className="hidden rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-1.5 sm:block">
                <Strikes strikes={usuario.strikes} oscuro />
              </div>
            )}
            <Notificaciones />
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-volt-400 font-display text-[13px] font-semibold text-pitch-950 ring-2 ring-white/10 ring-offset-2 ring-offset-pitch-950">
                {iniciales}
              </span>
              <div className="hidden leading-tight lg:block">
                <div className="text-sm font-medium">{usuario.nombre}</div>
                <div className="text-xs text-canvas/45">
                  {usuario.rol === 'encargado' ? 'Encargado' : usuario.codigo || usuario.email}
                </div>
              </div>
            </div>
            <button
              onClick={salir}
              title="Salir"
              className="grid h-9 w-9 place-items-center rounded-lg text-canvas/55 transition duration-200 hover:bg-white/[0.07] hover:text-canvas active:scale-95 sm:w-auto sm:gap-2 sm:px-3 sm:flex"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden text-sm sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      {/* Navegación inferior en móvil */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-2">
          {links.map((l) => {
            const activo = pathname === l.href;
            const Icon = l.icon;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition ${
                  activo ? 'text-pitch-800' : 'text-stone-400'
                }`}
              >
                <span className={`grid h-8 w-12 place-items-center rounded-full transition ${activo ? 'bg-volt-400' : ''}`}>
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                {l.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
