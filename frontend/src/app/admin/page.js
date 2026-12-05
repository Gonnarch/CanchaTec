'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, Check, Flag, Inbox, Lock, RotateCcw, Users, X } from 'lucide-react';
import Protegido from '@/components/Protegido';
import Aviso from '@/components/Aviso';
import EstadoCancha from '@/components/EstadoCancha';
import Strikes from '@/components/Strikes';
import { api } from '@/lib/api';
import { formatoDia, rango } from '@/lib/fechas';

export default function AdminPage() {
  return (
    <Protegido rol="encargado">
      <Panel />
    </Protegido>
  );
}

function Panel() {
  const [stats, setStats] = useState(null);
  const [canchas, setCanchas] = useState([]);
  const [reportes, setReportes] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [msg, setMsg] = useState({ tipo: '', texto: '' });

  const cargar = useCallback(async () => {
    try {
      const [s, c, r, u] = await Promise.all([
        api('/stats'),
        api('/canchas'),
        api('/reportes?estado=pendiente'),
        api('/usuarios'),
      ]);
      setStats(s);
      setCanchas(c);
      setReportes(r);
      setUsuarios(u);
    } catch (err) {
      setMsg({ tipo: 'error', texto: err.message });
    }
  }, []);

  useEffect(() => {
    cargar();
    window.addEventListener('canchatec:datos', cargar);
    return () => window.removeEventListener('canchatec:datos', cargar);
  }, [cargar]);

  async function hacer(fn, ok) {
    try {
      const r = await fn();
      setMsg({ tipo: 'ok', texto: typeof ok === 'function' ? ok(r) : ok });
      cargar();
    } catch (err) {
      setMsg({ tipo: 'error', texto: err.message });
    }
  }

  return (
    <div className="animate-fade-up space-y-6">
      <div>
        <p className="eyebrow mb-2">Administración</p>
        <h1 className="font-display text-4xl font-light leading-[1.05] text-ink sm:text-5xl">Panel del <span className="italic text-pitch-600">encargado</span></h1>
      </div>
      <Aviso tipo={msg.tipo} onClose={() => setMsg({ tipo: '', texto: '' })}>
        {msg.texto}
      </Aviso>

      {/* Bento: KPIs + reportes */}
      {stats && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Kpi label="Reportes pendientes" valor={stats.totales.reportesPendientes} icon={Flag} destacado={stats.totales.reportesPendientes > 0} />
          <Kpi label="Reservas hoy" valor={stats.totales.reservasHoy} icon={CalendarCheck} />
          <Kpi label="Bloqueados" valor={stats.totales.bloqueados} icon={Lock} />
          <Kpi label="Estudiantes" valor={stats.totales.estudiantes} icon={Users} />
        </div>
      )}

      {/* Reportes (lo más importante para el encargado) */}
      <section className="card overflow-hidden">
        <header className="flex items-center justify-between border-b border-line/70 px-5 py-4">
          <h2 className="font-display text-xl font-normal text-ink">Reportes pendientes</h2>
          {reportes.length > 0 && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">{reportes.length}</span>
          )}
        </header>
        {reportes.length === 0 && (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <span className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-pitch-50 text-pitch-600">
              <Inbox className="h-5 w-5" />
            </span>
            <p className="text-sm font-medium text-stone-600">Todo en orden</p>
            <p className="text-xs text-stone-400">No hay reportes por revisar.</p>
          </div>
        )}
        <div className="divide-y divide-line/70">
          {reportes.map((r) => (
            <div key={r.id} className="flex flex-col gap-4 px-5 py-4 transition hover:bg-canvas/50 md:flex-row md:items-center md:justify-between">
              <div className="flex min-w-0 gap-3">
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
                  <Flag className="h-4 w-4" />
                </span>
                <div className="min-w-0 text-sm">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <b className="text-ink">{r.reportado}</b>
                    {r.reportado_codigo && <span className="text-stone-400">{r.reportado_codigo}</span>}
                    <Strikes strikes={r.strikes} />
                  </div>
                  <div className="mt-0.5 text-stone-500">
                    {r.cancha} · <span className="capitalize">{formatoDia(r.fecha)}</span> · {rango(r.hora)}
                  </div>
                  <p className="mt-2 rounded-lg bg-canvas px-3 py-2 text-stone-600">
                    “{r.motivo}” <span className="text-stone-400">— {r.autor}</span>
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  className="btn-outline flex-1 md:flex-none"
                  onClick={() => hacer(() => api(`/reportes/${r.id}`, { method: 'PATCH', body: { accion: 'rechazar' } }), 'Reporte rechazado')}
                >
                  <X className="h-4 w-4" /> Rechazar
                </button>
                <button
                  className="btn-danger flex-1 md:flex-none"
                  onClick={() =>
                    hacer(
                      () => api(`/reportes/${r.id}`, { method: 'PATCH', body: { accion: 'confirmar' } }),
                      (res) =>
                        res.bloqueado
                          ? `${r.reportado} llegó a 3 strikes y quedó bloqueado 7 días`
                          : `Strike confirmado (${res.strikes}/3) para ${r.reportado}`
                    )
                  }
                >
                  <Check className="h-4 w-4" /> Confirmar strike
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Estados de cancha */}
      <section>
        <h2 className="mb-3 font-display text-xl font-normal text-ink">Estado de las canchas</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {canchas.map((c) => (
            <EditorCancha
              key={c.id + c.estado + (c.aviso || '')}
              cancha={c}
              onGuardar={(estado, aviso) =>
                hacer(() => api(`/canchas/${c.id}`, { method: 'PATCH', body: { estado, aviso } }), `${c.nombre}: ${estado}`)
              }
            />
          ))}
        </div>
      </section>

      {/* Gráficos */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-2">
          <Barras titulo="Reservas por cancha" subtitulo="Últimos 30 días" datos={stats.porCancha.map((x) => ({ label: x.cancha, total: x.total }))} />
          <Columnas titulo="Horas más demandadas" subtitulo="Turnos reservados por hora" datos={stats.porHora.map((x) => ({ label: x.hora, total: x.total }))} />
        </div>
      )}

      {/* Usuarios */}
      <section className="card overflow-hidden">
        <header className="border-b border-line/70 px-5 py-4">
          <h2 className="font-display text-xl font-normal text-ink">Estudiantes</h2>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-canvas/60 text-[11px] uppercase tracking-wider text-stone-400">
              <tr>
                <th className="px-5 py-3 font-semibold">Nombre</th>
                <th className="font-semibold">Correo</th>
                <th className="font-semibold">Código</th>
                <th className="font-semibold">Strikes</th>
                <th className="font-semibold">Estado</th>
                <th className="px-5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {usuarios.map((u) => (
                <tr key={u.id} className="transition hover:bg-canvas/50">
                  <td className="px-5 py-3 font-medium text-ink">{u.nombre}</td>
                  <td className="text-stone-500">{u.email}</td>
                  <td className="tabular-nums text-stone-500">{u.codigo || '—'}</td>
                  <td>
                    <Strikes strikes={u.strikes} />
                  </td>
                  <td>
                    {u.bloqueado ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-200">
                        <Lock className="h-3 w-3" /> Hasta {new Date(u.bloqueadoHasta).toLocaleDateString('es-PE')}
                      </span>
                    ) : (
                      <span className="rounded-full bg-pitch-50 px-2.5 py-0.5 text-xs font-medium text-pitch-700 ring-1 ring-inset ring-pitch-200">
                        Activo
                      </span>
                    )}
                  </td>
                  <td className="px-5 text-right">
                    {(u.bloqueado || u.strikes > 0) && (
                      <button
                        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-pitch-700 transition hover:bg-pitch-50"
                        onClick={() => hacer(() => api(`/usuarios/${u.id}/desbloquear`, { method: 'PATCH' }), `${u.nombre} desbloqueado`)}
                      >
                        <RotateCcw className="h-3 w-3" /> Reiniciar strikes
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Kpi({ label, valor, icon: Icon, destacado }) {
  return (
    <div
      className={`relative overflow-hidden rounded-[20px] p-5 transition duration-200 ${
        destacado ? 'bg-pitch-950 text-canvas shadow-[0_20px_40px_-20px_rgba(15,29,14,0.75)]' : 'card'
      }`}
    >
      {destacado && <div className="pitch-lines absolute inset-0 opacity-70" />}
      <div className="relative flex items-start justify-between">
        <span className={`text-xs font-medium ${destacado ? 'text-canvas/55' : 'text-stone-500'}`}>{label}</span>
        <span className={`grid h-8 w-8 place-items-center rounded-lg ${destacado ? 'bg-volt-400 text-pitch-950' : 'bg-canvas text-stone-500'}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="relative mt-3 font-display text-5xl font-light tabular-nums">{valor}</div>
    </div>
  );
}

function EditorCancha({ cancha, onGuardar }) {
  const [estado, setEstado] = useState(cancha.estado);
  const [aviso, setAviso] = useState(cancha.aviso || '');
  const cambio = estado !== cancha.estado || aviso !== (cancha.aviso || '');
  const opciones = [
    { v: 'disponible', t: 'Disponible', on: 'bg-pitch-600 text-white' },
    { v: 'mantenimiento', t: 'Manten.', on: 'bg-amber-500 text-white' },
    { v: 'inhabilitada', t: 'Inhabil.', on: 'bg-rose-600 text-white' },
  ];
  return (
    <div className="card flex flex-col p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="font-display text-lg font-normal text-ink">{cancha.nombre}</span>
        <EstadoCancha estado={cancha.estado} />
      </div>
      {/* Control segmentado (mismo estado que el select original) */}
      <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-canvas p-1">
        {opciones.map((o) => (
          <button
            key={o.v}
            type="button"
            onClick={() => setEstado(o.v)}
            className={`rounded-lg py-1.5 text-xs font-semibold transition duration-150 ${
              estado === o.v ? `${o.on} shadow-sm` : 'text-stone-500 hover:bg-white hover:text-stone-700'
            }`}
          >
            {o.t}
          </button>
        ))}
      </div>
      {estado !== 'disponible' && (
        <input className="input mb-3" placeholder="Aviso (ej: cambio de grass)" value={aviso} onChange={(e) => setAviso(e.target.value)} />
      )}
      <button className="btn-primary mt-auto w-full" disabled={!cambio} onClick={() => onGuardar(estado, aviso)}>
        Guardar
      </button>
    </div>
  );
}

// Barras horizontales (sin librerías)
function Barras({ titulo, subtitulo, datos }) {
  const max = Math.max(1, ...datos.map((d) => d.total));
  return (
    <section className="card p-5">
      <h2 className="font-display text-xl font-normal text-ink">{titulo}</h2>
      <p className="mb-5 text-xs text-stone-400">{subtitulo}</p>
      <div className="space-y-4">
        {datos.map((d) => (
          <div key={d.label}>
            <div className="mb-1.5 flex justify-between text-sm">
              <span className="text-stone-600">{d.label}</span>
              <span className="font-display font-semibold tabular-nums text-ink">{d.total}</span>
            </div>
            <div className="h-2.5 rounded-full bg-canvas">
              <div
                className="h-2.5 rounded-full bg-gradient-to-r from-pitch-600 to-pitch-500 transition-[width] duration-500"
                style={{ width: `${(d.total / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// Columnas verticales por hora; la más alta resaltada en volt
function Columnas({ titulo, subtitulo, datos }) {
  const max = Math.max(1, ...datos.map((d) => d.total));
  return (
    <section className="card p-5">
      <h2 className="font-display text-xl font-normal text-ink">{titulo}</h2>
      <p className="mb-5 text-xs text-stone-400">{subtitulo}</p>
      <div className="flex h-40 items-end gap-1.5">
        {datos.map((d) => {
          const pico = d.total === max && d.total > 0;
          return (
            <div key={d.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[10px] font-semibold tabular-nums text-stone-500 opacity-0 transition group-hover:opacity-100">{d.total}</span>
              <div
                className={`w-full rounded-t-md transition-[height] duration-500 ${pico ? 'bg-volt-400' : 'bg-pitch-200 group-hover:bg-pitch-500'}`}
                style={{ height: `${Math.max(4, (d.total / max) * 100)}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-1.5">
        {datos.map((d) => (
          <span key={d.label} className="flex-1 text-center text-[10px] tabular-nums text-stone-400">
            {d.label.replace(':00', '')}
          </span>
        ))}
      </div>
    </section>
  );
}
