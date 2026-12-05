// Todo se calcula en hora de Lima, sin importar dónde corra el servidor (Render usa UTC).
const TZ = 'America/Lima';
const HORA_APERTURA = 10; // primer turno 10:00
const HORA_CIERRE = 20;   // último turno 19:00 - 20:00

function ahoraLima() {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const p = Object.fromEntries(partes.map((x) => [x.type, x.value]));
  return {
    fecha: `${p.year}-${p.month}-${p.day}`,
    hora: Number(p.hour) % 24,
    minuto: Number(p.minute),
  };
}

// 0 = domingo
function diaSemana(fecha) {
  const [y, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function sumarDias(fecha, dias) {
  const [y, m, d] = fecha.split('-').map(Number);
  const f = new Date(Date.UTC(y, m - 1, d + dias));
  return f.toISOString().slice(0, 10);
}

// Devuelve null si el turno es válido, o el mensaje de error
function validarTurno(fecha, hora) {
  const ahora = ahoraLima();
  if (diaSemana(fecha) === 0) return 'Los domingos no hay atención';
  if (hora < HORA_APERTURA || hora > HORA_CIERRE - 1) return 'El horario es de 10:00 a 20:00';
  if (fecha < ahora.fecha) return 'No puedes reservar en una fecha pasada';
  if (fecha > sumarDias(ahora.fecha, 7)) return 'Solo puedes reservar hasta 7 días adelante';
  if (fecha === ahora.fecha && hora <= ahora.hora) return 'Ese turno ya empezó o ya pasó';
  return null;
}

// ¿El turno ya terminó? (para poder reportar)
function turnoTerminado(fecha, hora) {
  const ahora = ahoraLima();
  if (fecha < ahora.fecha) return true;
  if (fecha > ahora.fecha) return false;
  return ahora.hora >= hora + 1;
}

// ¿El turno todavía no empieza? (para poder editar / eliminar)
function turnoFuturo(fecha, hora) {
  const ahora = ahoraLima();
  if (fecha > ahora.fecha) return true;
  if (fecha < ahora.fecha) return false;
  return hora > ahora.hora;
}

module.exports = {
  TZ, HORA_APERTURA, HORA_CIERRE,
  ahoraLima, diaSemana, sumarDias, validarTurno, turnoTerminado, turnoFuturo,
};
