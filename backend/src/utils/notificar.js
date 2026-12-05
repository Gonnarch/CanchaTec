// Crea notificaciones para uno o varios usuarios.
// Recibe el pool o una conexión (para usarlo dentro de una transacción).
const { ahoraLima } = require('./tiempo');

async function notificar(db, usuarioIds, { tipo, titulo, mensaje, clave = null }) {
  const ids = [...new Set([].concat(usuarioIds).filter(Boolean))];
  if (!ids.length) return;
  const filas = ids.map((id) => [id, tipo, titulo, mensaje.slice(0, 255), clave]);
  // INSERT IGNORE: si ya existe la misma clave para ese usuario, no se duplica
  await db.query(
    `INSERT IGNORE INTO notificaciones (usuario_id, tipo, titulo, mensaje, clave, created_at)
     SELECT v.*, UTC_TIMESTAMP() FROM (${filas.map(() => 'SELECT ? AS u, ? AS t, ? AS ti, ? AS m, ? AS c').join(' UNION ALL ')}) v`,
    filas.flat()
  );
}

async function notificarEncargados(db, datos) {
  const [rows] = await db.query(`SELECT id FROM usuarios WHERE rol = 'encargado'`);
  await notificar(db, rows.map((r) => r.id), datos);
}

// Recordatorios automáticos calculados al consultar (sin cron: Render gratis se duerme).
//  - 30 min antes de empezar el turno
//  - 10 min antes de que termine, para liberar la cancha a tiempo
async function generarRecordatorios(db, usuarioId, ahora = ahoraLima()) {
  const [reservas] = await db.query(
    `SELECT r.id, r.hora, c.nombre AS cancha FROM reservas r JOIN canchas c ON c.id = r.cancha_id
     WHERE r.usuario_id = ? AND r.fecha = ?`,
    [usuarioId, ahora.fecha]
  );
  for (const r of reservas) {
    if (ahora.hora === r.hora - 1 && ahora.minuto >= 30) {
      await notificar(db, usuarioId, {
        tipo: 'recordatorio',
        titulo: 'Tu turno empieza pronto',
        mensaje: `${r.cancha} a las ${r.hora}:00. ¡Llega a tiempo!`,
        clave: `inicio-${r.id}`,
      });
    }
    if (ahora.hora === r.hora && ahora.minuto >= 50) {
      await notificar(db, usuarioId, {
        tipo: 'fin_turno',
        titulo: 'Tu turno está por terminar',
        mensaje: `Libera ${r.cancha} a las ${r.hora + 1}:00 para no recibir reportes.`,
        clave: `fin-${r.id}`,
      });
    }
  }
}

// '2026-12-07' -> 'lun 7 dic'
function fechaCorta(fecha) {
  const [y, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12))
    .toLocaleDateString('es-PE', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' })
    .replace(/\./g, '').replace(',', '');
}

module.exports = { fechaCorta, notificar, notificarEncargados, generarRecordatorios };
