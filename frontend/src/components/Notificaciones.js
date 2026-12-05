'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlarmClock,
  Bell,
  CalendarX2,
  CheckCheck,
  CheckCircle2,
  Flag,
  Hourglass,
  Lock,
  RotateCcw,
  ShieldAlert,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

const CADA_MS = 30000;

// Icono y color por tipo de aviso
const TIPOS = {
  recordatorio: { icon: AlarmClock, caja: 'bg-pitch-100 text-pitch-700' },
  fin_turno: { icon: Hourglass, caja: 'bg-amber-100 text-amber-700' },
  reserva_anulada: { icon: CalendarX2, caja: 'bg-rose-100 text-rose-700' },
  cancha_estado: { icon: Wrench, caja: 'bg-amber-100 text-amber-700' },
  cancha_disponible: { icon: CheckCircle2, caja: 'bg-pitch-100 text-pitch-700' },
  nuevo_reporte: { icon: Flag, caja: 'bg-amber-100 text-amber-700' },
  strike: { icon: ShieldAlert, caja: 'bg-amber-100 text-amber-700' },
  bloqueo: { icon: Lock, caja: 'bg-rose-100 text-rose-700' },
  desbloqueo: { icon: RotateCcw, caja: 'bg-pitch-100 text-pitch-700' },
  reporte_confirmado: { icon: CheckCircle2, caja: 'bg-pitch-100 text-pitch-700' },
  reporte_rechazado: { icon: XCircle, caja: 'bg-stone-200 text-stone-600' },
};
// Avisos que cambian strikes/bloqueo: refrescan el usuario
const CAMBIAN_USUARIO = ['strike', 'bloqueo', 'desbloqueo'];
// Avisos que cambian canchas/reservas: las pantallas abiertas recargan sus datos
const CAMBIAN_DATOS = ['reserva_anulada', 'cancha_estado', 'cancha_disponible', 'bloqueo', 'nuevo_reporte'];

function hace(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'ahora';
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  return d === 1 ? 'ayer' : `hace ${d} días`;
}

function Icono({ tipo, size = 'h-9 w-9' }) {
  const t = TIPOS[tipo] || { icon: Bell, caja: 'bg-stone-100 text-stone-600' };
  const I = t.icon;
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl ${size} ${t.caja}`}>
      <I className="h-4 w-4" />
    </span>
  );
}

export default function Notificaciones() {
  const { refrescar } = useAuth();
  const [datos, setDatos] = useState({ noLeidas: 0, items: [] });
  const [abierto, setAbierto] = useState(false);
  const [toasts, setToasts] = useState([]);
  const ultimoId = useRef(null);
  const caja = useRef(null);

  const cargar = useCallback(async () => {
    try {
      const d = await api('/notificaciones');
      const maxId = d.items[0]?.id ?? 0;
      // En la primera carga solo se guarda el último id; después, lo nuevo sale como toast
      if (ultimoId.current !== null && maxId > ultimoId.current) {
        const nuevas = d.items.filter((n) => n.id > ultimoId.current && !n.leida).slice(0, 3);
        setToasts((t) => [...nuevas.reverse(), ...t].slice(0, 3));
        if (nuevas.some((n) => CAMBIAN_USUARIO.includes(n.tipo))) refrescar();
        if (nuevas.some((n) => CAMBIAN_DATOS.includes(n.tipo))) window.dispatchEvent(new Event('canchatec:datos'));
        nuevas.forEach((n) => setTimeout(() => setToasts((t) => t.filter((x) => x.id !== n.id)), 7000));
      }
      ultimoId.current = Math.max(maxId, ultimoId.current ?? 0);
      setDatos(d);
    } catch {
      /* sin conexión: se reintenta en el siguiente ciclo */
    }
  }, [refrescar]);

  useEffect(() => {
    const primera = setTimeout(cargar, 0);
    const id = setInterval(cargar, CADA_MS);
    const alVolver = () => document.visibilityState === 'visible' && cargar();
    // Otras pantallas avisan con este evento cuando hacen algo que genera notificaciones
    window.addEventListener('canchatec:notificaciones', cargar);
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      clearTimeout(primera);
      clearInterval(id);
      window.removeEventListener('canchatec:notificaciones', cargar);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [cargar]);

  // Cerrar al hacer clic fuera o con Escape
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e) => caja.current && !caja.current.contains(e.target) && setAbierto(false);
    const esc = (e) => e.key === 'Escape' && setAbierto(false);
    document.addEventListener('mousedown', fuera);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fuera);
      document.removeEventListener('keydown', esc);
    };
  }, [abierto]);

  async function leerTodas() {
    setDatos((d) => ({ noLeidas: 0, items: d.items.map((n) => ({ ...n, leida: true })) }));
    await api('/notificaciones/leer-todas', { method: 'PATCH' }).catch(() => {});
  }

  async function leer(n) {
    if (n.leida) return;
    setDatos((d) => ({
      noLeidas: Math.max(0, d.noLeidas - 1),
      items: d.items.map((x) => (x.id === n.id ? { ...x, leida: true } : x)),
    }));
    await api(`/notificaciones/${n.id}/leer`, { method: 'PATCH' }).catch(() => {});
  }

  return (
    <>
      <div className="relative" ref={caja}>
        <button
          onClick={() => setAbierto((a) => !a)}
          aria-label={`Notificaciones${datos.noLeidas ? `, ${datos.noLeidas} sin leer` : ''}`}
          aria-expanded={abierto}
          className={`relative grid h-9 w-9 place-items-center rounded-full transition duration-200 active:scale-95 ${
            abierto ? 'bg-canvas text-pitch-950' : 'text-canvas/70 hover:bg-white/[0.07] hover:text-canvas'
          }`}
        >
          <Bell className={`h-[18px] w-[18px] ${datos.noLeidas ? 'origin-top animate-[campana_1.2s_ease-in-out_1]' : ''}`} />
          {datos.noLeidas > 0 && (
            <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-volt-400 px-1 text-[10px] font-semibold tabular-nums text-pitch-950 ring-2 ring-pitch-950">
              {datos.noLeidas > 9 ? '9+' : datos.noLeidas}
            </span>
          )}
        </button>

        {abierto && (
          <div className="fixed inset-x-3 top-[76px] z-50 animate-pop overflow-hidden rounded-[22px] border border-line bg-canvas text-ink shadow-[0_24px_60px_-20px_rgba(15,29,14,0.45)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[380px]">
            <header className="flex items-center justify-between border-b border-line/70 px-5 py-4">
              <div>
                <h2 className="font-display text-xl font-normal leading-none">
                  Notifi<span className="italic text-pitch-600">caciones</span>
                </h2>
                <p className="mt-1 text-xs text-stone-500">
                  {datos.noLeidas ? `${datos.noLeidas} sin leer` : 'Estás al día'}
                </p>
              </div>
              {datos.noLeidas > 0 && (
                <button
                  onClick={leerTodas}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-pitch-700 transition hover:bg-pitch-50"
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Marcar todo
                </button>
              )}
            </header>

            <div className="max-h-[min(440px,calc(100vh-180px))] overflow-y-auto overscroll-contain">
              {datos.items.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-12 text-center">
                  <span className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-pitch-50 text-pitch-600">
                    <Bell className="h-5 w-5" />
                  </span>
                  <p className="text-sm font-medium text-stone-600">Nada por aquí todavía</p>
                  <p className="text-xs text-stone-400">Te avisaremos de tus turnos y reportes.</p>
                </div>
              ) : (
                <ul className="divide-y divide-line/60">
                  {datos.items.map((n) => (
                    <li key={n.id}>
                      <button
                        onClick={() => leer(n)}
                        className={`flex w-full gap-3 px-5 py-3.5 text-left transition hover:bg-white/70 ${n.leida ? '' : 'bg-white/60'}`}
                      >
                        <Icono tipo={n.tipo} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-2">
                            <span className={`text-sm leading-snug ${n.leida ? 'text-stone-600' : 'font-medium text-ink'}`}>{n.titulo}</span>
                            {!n.leida && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-volt-500" />}
                          </span>
                          <span className="mt-0.5 block text-[13px] leading-snug text-stone-500">{n.mensaje}</span>
                          <span className="mt-1 block text-[11px] text-stone-400">{hace(n.created_at)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Toasts de avisos nuevos (portal: la navbar con blur no debe contenerlos) */}
      {toasts.length > 0 &&
        createPortal(
          <div className="pointer-events-none fixed inset-x-3 bottom-24 z-[60] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:items-end md:bottom-6">
            {toasts.map((n) => (
              <div
                key={n.id}
                role="status"
                className="pointer-events-auto flex w-full max-w-sm animate-pop items-start gap-3 rounded-2xl border border-line bg-canvas p-4 text-ink shadow-[0_20px_50px_-18px_rgba(15,29,14,0.5)]"
              >
                <Icono tipo={n.tipo} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium leading-snug">{n.titulo}</p>
                  <p className="mt-0.5 text-[13px] leading-snug text-stone-500">{n.mensaje}</p>
                </div>
                <button
                  onClick={() => setToasts((t) => t.filter((x) => x.id !== n.id))}
                  className="-mr-1 -mt-1 grid h-7 w-7 place-items-center rounded-lg text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
                  aria-label="Cerrar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}
