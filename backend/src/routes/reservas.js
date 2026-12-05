const router = require('express').Router();
const { z } = require('zod');
const db = require('../config/db');
const { requireAuth, requireRol } = require('../middleware/auth');
const { estadoUsuario } = require('../utils/bloqueo');
const { notificar, fechaCorta } = require('../utils/notificar');
const { validarTurno, turnoFuturo, turnoTerminado, ahoraLima } = require('../utils/tiempo');

const fechaSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida (YYYY-MM-DD)');

const reservaSchema = z.object({
  cancha_id: z.coerce.number().int().positive(),
  fecha: fechaSchema,
  hora: z.coerce.number().int(),
});

const SELECT_RESERVA = `
  SELECT r.id, r.fecha, r.hora, r.cancha_id, c.nombre AS cancha, c.tipo,
         r.usuario_id, u.nombre AS usuario, u.codigo
  FROM reservas r
  JOIN canchas c ON c.id = r.cancha_id
  JOIN usuarios u ON u.id = r.usuario_id`;

function conFlags(r, userId) {
  return {
    ...r,
    mia: r.usuario_id === userId,
    editable: turnoFuturo(r.fecha, r.hora),
    terminada: turnoTerminado(r.fecha, r.hora),
  };
}

// Traduce choques de índices UNIQUE (dos personas reservando al mismo tiempo)
function errorDuplicado(err, res) {
  if (err.code !== 'ER_DUP_ENTRY') throw err;
  if (err.message.includes('uq_usuario_dia')) {
    return res.status(409).json({ error: 'Ya tienes una reserva ese día (máximo 1 por día)' });
  }
  return res.status(409).json({ error: 'Ese turno ya fue reservado por otra persona' });
}

// Valida reglas comunes a crear y editar
async function validarReglas(req, res, { cancha_id, fecha, hora }) {
  const usuario = await estadoUsuario(db, req.user.id);
  if (usuario.bloqueado) {
    const hasta = new Date(usuario.bloqueadoHasta).toLocaleString('es-PE', {
      timeZone: 'America/Lima', dateStyle: 'medium', timeStyle: 'short',
    });
    res.status(403).json({ error: `Estás bloqueado por acumular 3 strikes hasta el ${hasta}` });
    return false;
  }
  const errTurno = validarTurno(fecha, hora);
  if (errTurno) {
    res.status(400).json({ error: errTurno });
    return false;
  }
  const [[cancha]] = await db.query('SELECT estado, aviso FROM canchas WHERE id = ?', [cancha_id]);
  if (!cancha) {
    res.status(404).json({ error: 'Cancha no encontrada' });
    return false;
  }
  if (cancha.estado !== 'disponible') {
    res.status(409).json({ error: `La cancha está en ${cancha.estado}${cancha.aviso ? ': ' + cancha.aviso : ''}` });
    return false;
  }
  return true;
}

// Reservas de un día (todos pueden ver las reservas de otros)
router.get('/', requireAuth, async (req, res) => {
  const fecha = fechaSchema.parse(req.query.fecha || ahoraLima().fecha);
  const [rows] = await db.query(`${SELECT_RESERVA} WHERE r.fecha = ? ORDER BY r.hora, r.cancha_id`, [fecha]);
  res.json(rows.map((r) => conFlags(r, req.user.id)));
});

// Mis reservas
router.get('/mias', requireAuth, async (req, res) => {
  const [rows] = await db.query(
    `${SELECT_RESERVA} WHERE r.usuario_id = ? ORDER BY r.fecha DESC, r.hora DESC LIMIT 50`,
    [req.user.id]
  );
  res.json(rows.map((r) => conFlags(r, req.user.id)));
});

// Crear
router.post('/', requireAuth, requireRol('estudiante'), async (req, res) => {
  const data = reservaSchema.parse(req.body);
  if (!(await validarReglas(req, res, data))) return;
  try {
    const [r] = await db.query('INSERT INTO reservas (usuario_id, cancha_id, fecha, hora) VALUES (?, ?, ?, ?)', [
      req.user.id, data.cancha_id, data.fecha, data.hora,
    ]);
    const [[nueva]] = await db.query(`${SELECT_RESERVA} WHERE r.id = ?`, [r.insertId]);
    res.status(201).json(conFlags(nueva, req.user.id));
  } catch (err) {
    errorDuplicado(err, res);
  }
});

// Editar (cambiar cancha, día u hora) — solo el dueño y antes de que empiece
router.put('/:id', requireAuth, requireRol('estudiante'), async (req, res) => {
  const data = reservaSchema.parse(req.body);
  const [[actual]] = await db.query('SELECT * FROM reservas WHERE id = ?', [req.params.id]);
  if (!actual) return res.status(404).json({ error: 'Reserva no encontrada' });
  if (actual.usuario_id !== req.user.id) return res.status(403).json({ error: 'Solo puedes editar tus reservas' });
  if (!turnoFuturo(actual.fecha, actual.hora)) {
    return res.status(400).json({ error: 'Ya no puedes editar una reserva que empezó o pasó' });
  }
  if (!(await validarReglas(req, res, data))) return;
  try {
    await db.query('UPDATE reservas SET cancha_id = ?, fecha = ?, hora = ? WHERE id = ?', [
      data.cancha_id, data.fecha, data.hora, actual.id,
    ]);
    const [[r]] = await db.query(`${SELECT_RESERVA} WHERE r.id = ?`, [actual.id]);
    res.json(conFlags(r, req.user.id));
  } catch (err) {
    errorDuplicado(err, res);
  }
});

// Eliminar — el dueño (antes de que empiece) o el encargado
router.delete('/:id', requireAuth, async (req, res) => {
  const [[actual]] = await db.query('SELECT * FROM reservas WHERE id = ?', [req.params.id]);
  if (!actual) return res.status(404).json({ error: 'Reserva no encontrada' });
  const esEncargado = req.user.rol === 'encargado';
  if (!esEncargado) {
    if (actual.usuario_id !== req.user.id) return res.status(403).json({ error: 'Solo puedes eliminar tus reservas' });
    if (!turnoFuturo(actual.fecha, actual.hora)) {
      return res.status(400).json({ error: 'Ya no puedes eliminar una reserva que empezó o pasó' });
    }
  }
  await db.query('DELETE FROM reservas WHERE id = ?', [actual.id]);
  // Si el encargado anula la reserva de un alumno, se le avisa
  if (esEncargado && actual.usuario_id !== req.user.id) {
    const [[c]] = await db.query('SELECT nombre FROM canchas WHERE id = ?', [actual.cancha_id]);
    await notificar(db, actual.usuario_id, {
      tipo: 'reserva_anulada',
      titulo: 'Tu reserva fue anulada',
      mensaje: `El encargado anuló tu reserva en ${c?.nombre || 'la cancha'} (${fechaCorta(actual.fecha)}, ${actual.hora}:00 - ${actual.hora + 1}:00).`,
    });
  }
  res.status(204).end();
});

module.exports = router;
