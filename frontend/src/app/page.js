'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRightLeft, Ban, CalendarClock, Clock, Flag, MapPin, Plus, Trash2 } from 'lucide-react';
import Protegido from '@/components/Protegido';
import FondoCancha from '@/components/FondoCancha';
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
    // Recarga cuando llega un aviso que cambia canchas o reservas
    window.addEventListener('canchatec:datos', cargar);
    return () => window.removeEventListener('canchatec:datos', cargar);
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
          className={`group flex h-full flex-col justify-between rounded-[14px] px-3 py-2 text-xs transition duration-150 ${
            r.mia
              ? 'bg-volt-400 text-pitch-950 shadow-[0_1px_0_rgba(255,255,255,0.45)_inset,0_10px_22px_-12px_rgba(120,150,40,0.9)]'
              : 'stripes border border-line bg-stone-50/80 text-stone-600'
          }`}
        >
          <div className="min-w-0">
            <div className="truncate font-medium">{r.mia ? 'Tu reserva' : r.usuario}</div>
            {r.codigo && !r.mia && <div className="truncate text-[11px] text-stone-400">{r.codigo}</div>}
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
          className={`grid h-full place-items-center rounded-[14px] text-[11px] ${
            !disponible ? 'stripes bg-amber-50/50 text-amber-700/50' : !futuro ? 'bg-stone-100/40 text-stone-300' : 'border border-dashed border-line/80 text-stone-300'
          }`}
        >
          {!disponible ? 'No disponible' : !futuro ? 'Pasado' : 'Libre'}
        </div>
      );
    }

    const mover = miReservaDelDia && miReservaDelDia.editable;
    if (miReservaDelDia && !mover) {
      return <div className="grid h-full place-items-center rounded-[14px] border border-dashed border-line/80 text-[11px] text-stone-300">Libre</div>;
    }
    return (
      <button
        onClick={() => setAccion({ tipo: mover ? 'mover' : 'reservar', cancha, hora })}
        className={`group flex h-full w-full items-center justify-center gap-1.5 rounded-[14px] border text-xs font-medium transition duration-200 active:scale-[0.97] ${
          mover
            ? 'border-dashed border-line bg-white/60 text-stone-400 hover:border-pitch-500 hover:bg-pitch-50 hover:text-pitch-700'
            : 'border-pitch-100 bg-pitch-50/70 text-pitch-700 hover:-translate-y-0.5 hover:border-pitch-900 hover:bg-pitch-900 hover:text-canvas hover:shadow-[0_12px_22px_-12px_rgba(15,29,14,0.7)]'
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
      <div className="relative mb-8 grid min-h-[230px] gap-5 overflow-hidden rounded-[28px] bg-pitch-950 p-6 shadow-[0_30px_60px_-30px_rgba(15,29,14,0.65)] sm:p-9 lg:grid-cols-[1fr_auto] lg:items-end">
        <FondoCancha overlay="banner" mostrarEtiqueta={false} intervalo={8000} />
        <div className="relative">
          <p className="mb-3 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-volt-300/90">
            <span className="h-px w-8 bg-volt-400/60" /> Polideportivo Tecsup
          </p>
          <h1 className="font-display text-4xl font-light leading-[1.05] text-canvas sm:text-5xl">
            {esEstudiante ? (
              <>
                Hola, <span className="italic text-volt-400">{usuario.nombre.split(' ')[0]}</span>
              </>
            ) : (
              <>
                Reservas <span className="italic text-volt-400">del día</span>
              </>
            )}
          </h1>
          <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-canvas/70">
            <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> Turnos de 1 hora</span>
            <span className="inline-flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" /> Lun a sáb · 10:00 – 20:00</span>
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> 1 reserva por día</span>
          </p>
        </div>

        {esEstudiante && !usuario.bloqueado && (
          <div
            className={`relative overflow-hidden rounded-[20px] p-5 lg:min-w-80 ${
              miReservaDelDia
                ? 'border border-white/15 bg-white/10 text-canvas shadow-[0_20px_40px_-20px_rgba(0,0,0,0.6)] backdrop-blur-md'
                : 'card'
            }`}
          >
            {miReservaDelDia ? (
              <>
                <div className="pitch-lines absolute inset-0" />
                <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-volt-400/20 blur-2xl" />
                <div className="relative">
                  <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-volt-400">Tu turno · {fecha === hoy ? 'hoy' : formatoDia(fecha)}</p>
                  <p className="mt-2 font-display text-3xl font-light tabular-nums">{rango(miReservaDelDia.hora)}</p>
                  <p className="mt-0.5 text-sm text-canvas/55">{miReservaDelDia.cancha}</p>
                </div>
              </>
            ) : (
              <>
                <p className="eyebrow">{fecha === hoy ? 'Hoy' : formatoDia(fecha)}</p>
                <p className="mt-2 font-display text-4xl font-light tabular-nums text-ink">
                  {libres} <span className="font-sans text-sm font-normal text-stone-500">turnos libres</span>
                </p>
                <p className="text-sm text-stone-500">Elige uno en la grilla para reservar.</p>
              </>
            )}
          </div>
        )}
      </div>

      {usuario.bloqueado && (
        <Aviso tipo="error">
          Tienes 3 strikes: puedes ver las reservas, pero no reservar hasta el{' '}
          {new Date(usuario.bloqueadoHasta).toLocaleString('es-PE', {
            timeZone: 'America/Lima',
            dateStyle: 'medium',
            timeStyle: 'short',
          })}
        </Aviso>
      )}
      <Aviso tipo={msg.tipo} onClose={() => setMsg({ tipo: '', texto: '' })}>
        {msg.texto}
      </Aviso>

      {/* Selector de día */}
      <div className="-mx-4 mb-6 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:none]">
        {dias.map((d) => {
          const activo = d === fecha;
          return (
            <button
              key={d}
              onClick={() => setFecha(d)}
              className={`min-w-[78px] snap-start rounded-2xl border px-3 py-3 text-center capitalize transition duration-200 active:scale-95 ${
                activo
                  ? 'border-pitch-950 bg-pitch-950 text-canvas shadow-[0_14px_28px_-14px_rgba(15,29,14,0.8)]'
                  : 'border-line bg-white/70 text-stone-600 hover:-translate-y-0.5 hover:border-stone-300 hover:bg-white'
              }`}
            >
              <div className={`text-[11px] font-medium ${activo ? 'text-volt-400' : 'text-stone-400'}`}>
                {d === hoy ? 'Hoy' : formatoDia(d, { weekday: 'short' })}
              </div>
              <div className="my-0.5 font-display text-2xl font-normal leading-tight">{formatoDia(d, { day: 'numeric' })}</div>
              <div className={`text-[11px] ${activo ? 'text-canvas/55' : 'text-stone-400'}`}>{formatoDia(d, { month: 'short' })}</div>
            </button>
          );
        })}
      </div>

      {/* Avisos de canchas no disponibles */}
      {canchas
        .filter((c) => c.estado !== 'disponible')
        .map((c) => (
          <Aviso key={c.id} tipo="warn">
            <b>{c.nombre}</b> {c.estado === 'mantenimiento' ? 'está en mantenimiento' : 'está inhabilitada'}
            {c.aviso ? `: ${c.aviso}` : ''}. No se puede reservar por ahora.
          </Aviso>
        ))}

      {/* Grilla */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <div
            className="grid min-w-[620px] gap-x-2.5 gap-y-2 p-3 sm:p-5"
            style={{ gridTemplateColumns: `76px repeat(${canchas.length}, minmax(160px, 1fr))` }}
          >
            <div className="sticky left-0 z-10" />
            {canchas.map((c) => (
              <div key={c.id} className="rounded-2xl border border-line/70 bg-canvas/70 px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-display text-[15px] font-medium text-ink">{c.nombre}</span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] ${
                      c.tipo === 'losa' ? 'bg-stone-200/70 text-stone-600' : 'bg-pitch-100 text-pitch-700'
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
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line/70 bg-canvas/50 px-5 py-3.5 text-[11px] text-stone-500">
          <Leyenda clase="border border-pitch-100 bg-pitch-50" texto="Libre" />
          <Leyenda clase="bg-volt-400" texto="Tu reserva" />
          <Leyenda clase="stripes border border-line bg-stone-50" texto="Ocupado" />
          <Leyenda clase="stripes bg-amber-50" texto="Cancha no disponible" />
        </div>
      </div>

      {accion && (
        <Modal titulo={textos[accion.tipo]} onClose={() => setAccion(null)}>
          <div className="mb-5 rounded-2xl border border-line/70 bg-white p-4">
            <div className="font-display text-xl font-normal text-ink">{accion.cancha.nombre}</div>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-500">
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
              <p className="mt-3 border-t border-line pt-3 text-sm text-stone-600">
                Reservado por <b className="text-ink">{accion.reserva.usuario}</b>
              </p>
            )}
          </div>
          {accion.tipo === 'mover' && (
            <p className="mb-5 flex items-start gap-2 text-sm text-stone-500">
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
      <span className={`h-3 w-3 rounded-[4px] ${clase}`} />
      {texto}
    </span>
  );
}

function FilaHora({ hora, canchas, renderCelda }) {
  return (
    <>
      <div className="sticky left-0 z-10 flex flex-col justify-center bg-white/90 pr-1 backdrop-blur-sm">
        <span className="font-display text-base font-normal tabular-nums text-ink">{hora}:00</span>
        <span className="text-[11px] tabular-nums text-stone-400">a {hora + 1}:00</span>
      </div>
      {canchas.map((c) => (
        <div key={c.id} className="h-[68px]">
          {renderCelda(c, hora)}
        </div>
      ))}
    </>
  );
}
