'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRightLeft, Ban, CalendarClock, Clock, Flag, MapPin, Plus, Trash2 } from 'lucide-react';
import Protegido from '@/components/Protegido';
import Modal from '@/components/Modal';
import Aviso from '@/components/Aviso';
import EstadoCancha from '@/components/EstadoCancha';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { HORAS, diasDisponibles, formatoDia, hoyLima, rango, turnoFuturo } from '@/lib/fechas';

const MODO_DEMO = process.env.NEXT_PUBLIC_MODO_DEMO === 'true';

export default function Home() {
  return (
    <Protegido>
      <Grilla />
    </Protegido>
  );
}

function Grilla() {
  const { usuario, refrescar } = useAuth();
  const dias = useMemo(() => diasDisponibles(), []);
  const [fecha, setFecha] = useState(dias[0]);
  const [canchas, setCanchas] = useState([]);
  const [reservas, setReservas] = useState([]);
  const [msg, setMsg] = useState({ tipo: '', texto: '' });
  const [accion, setAccion] = useState(null); // { tipo, cancha, hora, reserva }
  const [motivo, setMotivo] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const esEstudiante = usuario.rol === 'estudiante';
  const hoy = hoyLima();

  const cargar = useCallback(async () => {
    try {
      const [c, r] = await Promise.all([api('/canchas'), api(`/reservas?fecha=${fecha}`)]);
      setCanchas(c);
      setReservas(r);
    } catch (err) {
      setMsg({ tipo: 'error', texto: err.message });
    }
  }, [fecha]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const miReservaDelDia = reservas.find((r) => r.mia);
  const buscar = (canchaId, hora) => reservas.find((r) => r.cancha_id === canchaId && r.hora === hora);

  // Solo para mostrar: turnos libres del día seleccionado
  const libres = canchas
    .filter((c) => c.estado === 'disponible')
    .reduce((n, c) => n + HORAS.filter((h) => turnoFuturo(fecha, h) && !buscar(c.id, h)).length, 0);

  async function ejecutar() {
    setOcupado(true);
    try {
      const { tipo, cancha, hora, reserva } = accion;
      if (tipo === 'reservar') {
        await api('/reservas', { method: 'POST', body: { cancha_id: cancha.id, fecha, hora } });
        setMsg({ tipo: 'ok', texto: `Reservaste ${cancha.nombre} de ${rango(hora)}` });
      } else if (tipo === 'mover') {
        await api(`/reservas/${miReservaDelDia.id}`, { method: 'PUT', body: { cancha_id: cancha.id, fecha, hora } });
        setMsg({ tipo: 'ok', texto: `Tu reserva se movió a ${cancha.nombre}, ${rango(hora)}` });
      } else if (tipo === 'cancelar') {
        await api(`/reservas/${reserva.id}`, { method: 'DELETE' });
        setMsg({ tipo: 'ok', texto: 'Reserva eliminada' });
      } else if (tipo === 'reportar') {
        await api('/reportes', { method: 'POST', body: { reserva_id: reserva.id, motivo } });
        setMsg({ tipo: 'ok', texto: 'Reporte enviado al encargado. Él confirmará si corresponde un strike.' });
      }
      setAccion(null);
      setMotivo('');
      await cargar();
      refrescar();
    } catch (err) {
      setMsg({ tipo: 'error', texto: err.message });
      setAccion(null);
    } finally {
      setOcupado(false);
    }
  }

  function renderCelda(cancha, hora) {
    const r = buscar(cancha.id, hora);
    const futuro = turnoFuturo(fecha, hora);
    const disponible = cancha.estado === 'disponible';

    if (r) {
      const puedeReportar = esEstudiante && !r.mia && (MODO_DEMO || (r.terminada && fecha === hoy));
      return (
        <div
          className={`group flex h-full flex-col justify-between rounded-xl px-3 py-2 text-xs transition duration-150 ${
            r.mia
              ? 'bg-volt-400 text-pitch-950 shadow-[0_8px_20px_-10px_rgba(150,200,40,0.9)]'
              : 'stripes border border-slate-200 bg-slate-50 text-slate-600'
          }`}
        >
          <div className="min-w-0">
            <div className="truncate font-semibold">{r.mia ? 'Tu reserva' : r.usuario}</div>
            {r.codigo && !r.mia && <div className="truncate text-[11px] text-slate-400">{r.codigo}</div>}
          </div>
          <div className="flex gap-3">
            {r.mia && r.editable && (
              <button
                onClick={() => setAccion({ tipo: 'cancelar', cancha, hora, reserva: r })}
                className="inline-flex items-center gap-1 font-medium text-pitch-900/70 transition hover:text-rose-700"
              >
                <Trash2 className="h-3 w-3" /> Eliminar
              </button>
            )}
            {!esEstudiante && (
              <button
                onClick={() => setAccion({ tipo: 'cancelar', cancha, hora, reserva: r })}
                className="inline-flex items-center gap-1 font-medium text-rose-600 transition hover:text-rose-800"
              >
                <Ban className="h-3 w-3" /> Anular
              </button>
            )}
            {puedeReportar && (
              <button
                onClick={() => setAccion({ tipo: 'reportar', cancha, hora, reserva: r })}
                className="inline-flex items-center gap-1 font-medium text-amber-700 transition hover:text-amber-900"
              >
                <Flag className="h-3 w-3" /> Reportar
              </button>
            )}
          </div>
        </div>
      );
    }

    if (!futuro || !disponible || !esEstudiante || usuario.bloqueado) {
      return (
        <div
          className={`grid h-full place-items-center rounded-xl text-[11px] font-medium ${
            !disponible ? 'stripes bg-amber-50/40 text-amber-600/60' : 'text-slate-300'
          }`}
        >
          {!disponible ? 'No disponible' : !futuro ? 'Pasado' : 'Libre'}
        </div>
      );
    }

    const mover = miReservaDelDia && miReservaDelDia.editable;
    if (miReservaDelDia && !mover) {
      return <div className="grid h-full place-items-center rounded-xl text-[11px] font-medium text-slate-300">Libre</div>;
    }
    return (
      <button
        onClick={() => setAccion({ tipo: mover ? 'mover' : 'reservar', cancha, hora })}
        className={`group flex h-full w-full items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition duration-150 active:scale-[0.97] ${
          mover
            ? 'border-dashed border-slate-200 bg-white text-slate-400 hover:border-pitch-500 hover:bg-pitch-50 hover:text-pitch-700'
            : 'border-pitch-100 bg-pitch-50/60 text-pitch-700 hover:-translate-y-0.5 hover:border-pitch-500 hover:bg-pitch-50 hover:shadow-[0_8px_18px_-10px_rgba(22,128,85,0.6)]'
        }`}
      >
        {mover ? <ArrowRightLeft className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5 transition-transform group-hover:rotate-90" />}
        {mover ? 'Mover aquí' : 'Reservar'}
      </button>
    );
  }

  const textos = {
    reservar: 'Confirmar reserva',
    mover: 'Cambiar horario',
    cancelar: esEstudiante ? 'Eliminar reserva' : 'Anular reserva',
    reportar: 'Reportar reserva',
  };

  return (
    <div className="animate-fade-up">
      {/* Encabezado + tarjeta destacada */}
      <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="eyebrow mb-2">Polideportivo Tecsup</p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {esEstudiante ? `Hola, ${usuario.nombre.split(' ')[0]}` : 'Reservas del día'}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
            <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> Turnos de 1 hora</span>
            <span className="inline-flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" /> Lun a sáb · 10:00 – 20:00</span>
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> 1 reserva por día</span>
          </p>
        </div>

        {esEstudiante && !usuario.bloqueado && (
          <div
            className={`relative overflow-hidden rounded-2xl p-5 lg:min-w-80 ${
              miReservaDelDia ? 'bg-pitch-950 text-white' : 'border border-dashed border-pitch-200 bg-white'
            }`}
          >
            {miReservaDelDia ? (
              <>
                <div className="pitch-lines absolute inset-0 opacity-60" />
                <div className="relative">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-volt-400">Tu turno · {fecha === hoy ? 'hoy' : formatoDia(fecha)}</p>
                  <p className="mt-1 font-display text-2xl font-bold">{rango(miReservaDelDia.hora)}</p>
                  <p className="text-sm text-white/60">{miReservaDelDia.cancha}</p>
                </div>
              </>
            ) : (
              <>
                <p className="eyebrow">{fecha === hoy ? 'Hoy' : formatoDia(fecha)}</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink">
                  {libres} <span className="text-base font-medium text-slate-500">turnos libres</span>
                </p>
                <p className="text-sm text-slate-500">Elige uno en la grilla para reservar.</p>
              </>
            )}
          </div>
        )}
      </div>

      {usuario.bloqueado && (
        <Aviso tipo="error">
          Tienes 3 strikes y estás bloqueado hasta el{' '}
          {new Date(usuario.bloqueadoHasta).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' })}. Puedes ver las
          reservas pero no reservar.
        </Aviso>
      )}
      <Aviso tipo={msg.tipo} onClose={() => setMsg({ tipo: '', texto: '' })}>
        {msg.texto}
      </Aviso>

      {/* Selector de día */}
      <div className="-mx-4 mb-5 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:none]">
        {dias.map((d) => {
          const activo = d === fecha;
          return (
            <button
              key={d}
              onClick={() => setFecha(d)}
              className={`min-w-[76px] snap-start rounded-2xl border px-3 py-2.5 text-center capitalize transition duration-150 active:scale-95 ${
                activo
                  ? 'border-pitch-950 bg-pitch-950 text-white shadow-[0_10px_24px_-12px_rgba(5,36,26,0.8)]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className={`text-[11px] font-medium ${activo ? 'text-volt-400' : 'text-slate-400'}`}>
                {d === hoy ? 'Hoy' : formatoDia(d, { weekday: 'short' })}
              </div>
              <div className="font-display text-lg font-bold leading-tight">{formatoDia(d, { day: 'numeric' })}</div>
              <div className={`text-[11px] ${activo ? 'text-white/60' : 'text-slate-400'}`}>{formatoDia(d, { month: 'short' })}</div>
            </button>
          );
        })}
      </div>

      {/* Avisos de canchas no disponibles */}
      {canchas
        .filter((c) => c.estado !== 'disponible')
        .map((c) => (
          <Aviso key={c.id} tipo="warn">
            <b>{c.nombre}</b> está en {c.estado}
            {c.aviso ? `: ${c.aviso}` : ''}. No se puede reservar por ahora.
          </Aviso>
        ))}

      {/* Grilla */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <div
            className="grid min-w-[620px] gap-x-2 gap-y-2 p-3 sm:p-4"
            style={{ gridTemplateColumns: `76px repeat(${canchas.length}, minmax(160px, 1fr))` }}
          >
            <div className="sticky left-0 z-10 bg-white" />
            {canchas.map((c) => (
              <div key={c.id} className="rounded-xl bg-canvas px-3 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-display text-sm font-semibold text-ink">{c.nombre}</span>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      c.tipo === 'losa' ? 'bg-sky-100 text-sky-700' : 'bg-pitch-100 text-pitch-700'
                    }`}
                  >
                    {c.tipo === 'losa' ? 'Losa' : 'Grass'}
                  </span>
                </div>
                <div className="mt-2">
                  <EstadoCancha estado={c.estado} />
                </div>
              </div>
            ))}
            {HORAS.map((h) => (
              <FilaHora key={h} hora={h} canchas={canchas} renderCelda={renderCelda} />
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 bg-canvas/60 px-4 py-3 text-[11px] text-slate-500">
          <Leyenda clase="border border-pitch-100 bg-pitch-50" texto="Libre" />
          <Leyenda clase="bg-volt-400" texto="Tu reserva" />
          <Leyenda clase="stripes border border-slate-200 bg-slate-50" texto="Ocupado" />
          <Leyenda clase="stripes bg-amber-50" texto="Cancha no disponible" />
        </div>
      </div>

      {accion && (
        <Modal titulo={textos[accion.tipo]} onClose={() => setAccion(null)}>
          <div className="mb-5 rounded-xl bg-canvas p-4">
            <div className="font-display text-lg font-semibold text-ink">{accion.cancha.nombre}</div>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5 capitalize">
                <CalendarClock className="h-3.5 w-3.5" />
                {formatoDia(fecha, { weekday: 'long', day: 'numeric', month: 'long' })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {rango(accion.hora)}
              </span>
            </div>
            {accion.tipo === 'reportar' && (
              <p className="mt-3 border-t border-slate-200 pt-3 text-sm text-slate-600">
                Reservado por <b className="text-ink">{accion.reserva.usuario}</b>
              </p>
            )}
          </div>
          {accion.tipo === 'mover' && (
            <p className="mb-5 flex items-start gap-2 text-sm text-slate-500">
              <ArrowRightLeft className="mt-0.5 h-4 w-4 shrink-0 text-pitch-600" />
              Tu reserva actual ({rango(miReservaDelDia.hora)} en {miReservaDelDia.cancha}) se cambiará a este turno.
            </p>
          )}
          {accion.tipo === 'reportar' && (
            <textarea
              className="input mb-5 h-28 resize-none"
              placeholder="Ej: Su turno terminó a las 15:00 y siguen jugando"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button className="btn-outline" onClick={() => setAccion(null)}>
              Volver
            </button>
            <button
              className={accion.tipo === 'cancelar' ? 'btn-danger' : accion.tipo === 'reportar' ? 'btn-primary' : 'btn-volt'}
              disabled={ocupado || (accion.tipo === 'reportar' && motivo.trim().length < 5)}
              onClick={ejecutar}
            >
              {ocupado ? 'Procesando…' : 'Confirmar'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Leyenda({ clase, texto }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-3 w-3 rounded ${clase}`} />
      {texto}
    </span>
  );
}

function FilaHora({ hora, canchas, renderCelda }) {
  return (
    <>
      <div className="sticky left-0 z-10 flex flex-col justify-center bg-white pr-1">
        <span className="font-display text-sm font-semibold tabular-nums text-ink">{hora}:00</span>
        <span className="text-[11px] tabular-nums text-slate-400">a {hora + 1}:00</span>
      </div>
      {canchas.map((c) => (
        <div key={c.id} className="h-[68px]">
          {renderCelda(c, hora)}
        </div>
      ))}
    </>
  );
}
