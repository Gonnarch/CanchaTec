'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarX2, Clock, History, Pencil, Plus, Trash2 } from 'lucide-react';
import Protegido from '@/components/Protegido';
import Modal from '@/components/Modal';
import Aviso from '@/components/Aviso';
import Strikes from '@/components/Strikes';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { HORAS, diasDisponibles, formatoDia, rango } from '@/lib/fechas';

export default function MisReservasPage() {
  return (
    <Protegido rol="estudiante">
      <MisReservas />
    </Protegido>
  );
}

function MisReservas() {
  const { usuario } = useAuth();
  const [reservas, setReservas] = useState([]);
  const [canchas, setCanchas] = useState([]);
  const [msg, setMsg] = useState({ tipo: '', texto: '' });
  const [editando, setEditando] = useState(null);
  const [eliminando, setEliminando] = useState(null);
  const dias = useMemo(() => diasDisponibles(), []);

  const cargar = useCallback(async () => {
    try {
      const [r, c] = await Promise.all([api('/reservas/mias'), api('/canchas')]);
      setReservas(r);
      setCanchas(c);
    } catch (err) {
      setMsg({ tipo: 'error', texto: err.message });
    }
  }, []);

  useEffect(() => {
    cargar();
    window.addEventListener('canchatec:datos', cargar);
    return () => window.removeEventListener('canchatec:datos', cargar);
  }, [cargar]);

  const proximas = reservas.filter((r) => r.editable);
  const pasadas = reservas.filter((r) => !r.editable);

  async function guardar(e) {
    e.preventDefault();
    try {
      await api(`/reservas/${editando.id}`, {
        method: 'PUT',
        body: { cancha_id: Number(editando.cancha_id), fecha: editando.fecha, hora: Number(editando.hora) },
      });
      setMsg({ tipo: 'ok', texto: 'Reserva actualizada' });
      setEditando(null);
      cargar();
    } catch (err) {
      setMsg({ tipo: 'error', texto: err.message });
    }
  }

  async function eliminar() {
    try {
      await api(`/reservas/${eliminando.id}`, { method: 'DELETE' });
      setMsg({ tipo: 'ok', texto: 'Reserva eliminada' });
      setEliminando(null);
      cargar();
    } catch (err) {
      setMsg({ tipo: 'error', texto: err.message });
      setEliminando(null);
    }
  }

  return (
    <div className="animate-fade-up">
      <div className="mb-8 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <p className="eyebrow mb-2">Tu actividad</p>
          <h1 className="font-display text-4xl font-light leading-[1.05] text-ink sm:text-5xl">Mis <span className="italic text-pitch-600">reservas</span></h1>
        </div>
        <div className="card flex items-center gap-4 px-5 py-4">
          <Strikes strikes={usuario.strikes} />
          <span className="h-8 w-px bg-line" />
          <span className="max-w-[180px] text-xs leading-snug text-stone-500">Con 3 strikes quedas bloqueado 7 días</span>
        </div>
      </div>

      <Aviso tipo={msg.tipo} onClose={() => setMsg({ tipo: '', texto: '' })}>
        {msg.texto}
      </Aviso>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="eyebrow">Próximas · {proximas.length}</h2>
      </div>

      {proximas.length === 0 && (
        <div className="card mb-10 flex flex-col items-center px-6 py-12 text-center">
          <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-pitch-50 text-pitch-600">
            <CalendarX2 className="h-6 w-6" />
          </span>
          <p className="font-display text-xl font-normal text-ink">No tienes reservas próximas</p>
          <p className="mt-1 text-sm text-stone-500">Elige un turno libre y asegura tu cancha.</p>
          <Link href="/" className="btn-volt mt-5">
            <Plus className="h-4 w-4" /> Reservar ahora
          </Link>
        </div>
      )}

      <div className="mb-10 grid gap-4 sm:grid-cols-2">
        {proximas.map((r) => (
          <div key={r.id} className="card group flex overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-16px_rgba(13,23,19,0.25)]">
            {/* Talón tipo ticket */}
            <div className="flex w-24 shrink-0 flex-col items-center justify-center border-r border-dashed border-line bg-pitch-950 px-3 py-4 text-canvas">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-volt-400">
                {formatoDia(r.fecha, { weekday: 'short' })}
              </span>
              <span className="font-display text-4xl font-light leading-none">{formatoDia(r.fecha, { day: 'numeric' })}</span>
              <span className="text-[11px] capitalize text-canvas/55">{formatoDia(r.fecha, { month: 'short' })}</span>
            </div>
            <div className="flex flex-1 flex-col justify-between gap-4 p-4">
              <div>
                <div className="font-display text-lg font-normal text-ink">{r.cancha}</div>
                <div className="mt-1 inline-flex items-center gap-1.5 text-sm text-stone-500">
                  <Clock className="h-3.5 w-3.5" /> {rango(r.hora)}
                </div>
              </div>
              <div className="flex gap-2">
                <button className="btn-outline flex-1 py-2" onClick={() => setEditando({ ...r })}>
                  <Pencil className="h-3.5 w-3.5" /> Editar
                </button>
                <button
                  className="btn border border-rose-200 bg-white py-2 text-rose-600 hover:bg-rose-50 focus-visible:ring-rose-100"
                  onClick={() => setEliminando(r)}
                  aria-label="Eliminar"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <h2 className="eyebrow mb-3 flex items-center gap-2">
        <History className="h-3.5 w-3.5" /> Historial
      </h2>
      <div className="card divide-y divide-line/70">
        {pasadas.length === 0 && <p className="p-5 text-sm text-stone-500">Sin historial todavía.</p>}
        {pasadas.map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm transition hover:bg-canvas/60">
            <span className="flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-stone-300" />
              <span className="font-medium text-stone-700">{r.cancha}</span>
            </span>
            <span className="capitalize tabular-nums text-stone-500">
              {formatoDia(r.fecha)} · {rango(r.hora)}
            </span>
          </div>
        ))}
      </div>

      {editando && (
        <Modal titulo="Editar reserva" onClose={() => setEditando(null)}>
          <form onSubmit={guardar} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">Cancha</label>
              <select className="input" value={editando.cancha_id} onChange={(e) => setEditando({ ...editando, cancha_id: e.target.value })}>
                {canchas.map((c) => (
                  <option key={c.id} value={c.id} disabled={c.estado !== 'disponible'}>
                    {c.nombre} {c.estado !== 'disponible' ? `(${c.estado})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">Día</label>
              <select className="input capitalize" value={editando.fecha} onChange={(e) => setEditando({ ...editando, fecha: e.target.value })}>
                {dias.map((d) => (
                  <option key={d} value={d}>
                    {formatoDia(d, { weekday: 'long', day: 'numeric', month: 'long' })}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-stone-700">Horario</label>
              <select className="input" value={editando.hora} onChange={(e) => setEditando({ ...editando, hora: e.target.value })}>
                {HORAS.map((h) => (
                  <option key={h} value={h}>
                    {rango(h)}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <button type="button" className="btn-outline" onClick={() => setEditando(null)}>
                Cancelar
              </button>
              <button className="btn-volt">Guardar cambios</button>
            </div>
          </form>
        </Modal>
      )}

      {eliminando && (
        <Modal titulo="Eliminar reserva" onClose={() => setEliminando(null)}>
          <p className="mb-6 text-sm leading-relaxed text-stone-600">
            ¿Seguro que quieres eliminar tu reserva en <b className="text-ink">{eliminando.cancha}</b> ({formatoDia(eliminando.fecha)},{' '}
            {rango(eliminando.hora)})? El turno quedará libre para otros.
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button className="btn-outline" onClick={() => setEliminando(null)}>
              Volver
            </button>
            <button className="btn-danger" onClick={eliminar}>
              <Trash2 className="h-4 w-4" /> Eliminar
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
