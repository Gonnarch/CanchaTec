'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { CalendarDays, LayoutDashboard, LogOut, Ticket } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Strikes from './Strikes';
import Logo from './Logo';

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
      <header className="sticky top-0 z-40 border-b border-white/5 bg-pitch-950 text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link href="/" className="rounded-xl transition hover:opacity-90">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => {
              const activo = pathname === l.href;
              const Icon = l.icon;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition duration-150 ${
                    activo ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${activo ? 'text-volt-400' : ''}`} />
                  {l.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-3 sm:gap-4">
            {usuario.rol === 'estudiante' && (
              <div className="hidden rounded-full border border-white/10 bg-white/5 px-3 py-1.5 sm:block">
                <Strikes strikes={usuario.strikes} oscuro />
              </div>
            )}
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-pitch-500 to-pitch-700 text-xs font-bold ring-2 ring-white/10">
                {iniciales}
              </span>
              <div className="hidden leading-tight lg:block">
                <div className="text-sm font-medium">{usuario.nombre}</div>
                <div className="text-xs text-white/50">
                  {usuario.rol === 'encargado' ? 'Encargado' : usuario.codigo || usuario.email}
                </div>
              </div>
            </div>
            <button
              onClick={salir}
              title="Salir"
              className="grid h-9 w-9 place-items-center rounded-lg text-white/60 transition duration-150 hover:bg-white/10 hover:text-white active:scale-95 sm:w-auto sm:gap-2 sm:px-3 sm:flex"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden text-sm sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      {/* Navegación inferior en móvil */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-2">
          {links.map((l) => {
            const activo = pathname === l.href;
            const Icon = l.icon;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition ${
                  activo ? 'text-pitch-800' : 'text-slate-400'
                }`}
              >
                <span className={`grid h-8 w-12 place-items-center rounded-full transition ${activo ? 'bg-volt-400/70' : ''}`}>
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
