'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Navbar from './Navbar';
import Logo from './Logo';

// Envuelve páginas privadas: redirige a /login si no hay sesión, o si el rol no coincide
export default function Protegido({ rol, children }) {
  const { usuario, cargando } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (cargando) return;
    if (!usuario) router.replace('/login');
    else if (rol && usuario.rol !== rol) router.replace('/');
  }, [usuario, cargando, rol, router]);

  if (cargando || !usuario || (rol && usuario.rol !== rol)) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <div className="animate-pulse">
          <Logo claro={false} />
        </div>
        <span className="text-sm text-slate-400">Cargando…</span>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 md:pb-12 md:pt-8">{children}</main>
    </>
  );
}
