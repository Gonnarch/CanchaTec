// Utilidades de fecha en hora de Lima
const TZ = 'America/Lima';

export const HORAS = Array.from({ length: 10 }, (_, i) => 10 + i); // 10..19

export function hoyLima() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
}

export function horaLima() {
  return Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hour12: false }).format(new Date())
  ) % 24;
}

export function sumarDias(fecha, dias) {
  const [y, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + dias)).toISOString().slice(0, 10);
}

export function esDomingo(fecha) {
  const [y, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 0;
}

// Próximos días hábiles (hoy + 7, sin domingos)
export function diasDisponibles() {
  const hoy = hoyLima();
  return Array.from({ length: 8 }, (_, i) => sumarDias(hoy, i)).filter((f) => !esDomingo(f));
}

export function formatoDia(fecha, opciones = { weekday: 'short', day: 'numeric', month: 'short' }) {
  const [y, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('es-PE', { timeZone: 'UTC', ...opciones });
}

export function rango(hora) {
  return `${hora}:00 - ${hora + 1}:00`;
}

export function turnoFuturo(fecha, hora) {
  const hoy = hoyLima();
  if (fecha > hoy) return true;
  if (fecha < hoy) return false;
  return hora > horaLima();
}
