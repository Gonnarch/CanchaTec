const router = require('express').Router();
const { z } = require('zod');
const db = require('../config/db');
const { requireAuth, requireRol } = require('../middleware/auth');
const { notificar } = require('../utils/notificar');
const { ahoraLima } = require('../utils/tiempo');

router.get('/', requireAuth, async (req, res) => {
  const [rows] = await db.query('SELECT id, nombre, tipo, estado, aviso, updated_at FROM canchas ORDER BY id');
  res.json(rows);
});

const estadoSchema = z.object({
  estado: z.enum(['disponible', 'mantenimiento', 'inhabilitada']),
  aviso: z.string().trim().max(200).optional().nullable(),
});

// Solo el encargado cambia el estado de una cancha
router.patch('/:id', requireAuth, requireRol('encargado'), async (req, res) => {
  const { estado, aviso } = estadoSchema.parse(req.body);
  const [[antes]] = await db.query('SELECT estado FROM canchas WHERE id = ?', [req.params.id]);
  const [r] = await db.query('UPDATE canchas SET estado = ?, aviso = ? WHERE id = ?', [
    estado,
    estado === 'disponible' ? null : aviso || null,
    req.params.id,
  ]);
  if (!r.affectedRows) return res.status(404).json({ error: 'Cancha no encontrada' });
  const [[c]] = await db.query('SELECT id, nombre, tipo, estado, aviso, updated_at FROM canchas WHERE id = ?', [req.params.id]);
  // Avisar a quienes tienen reservas próximas en esta cancha si cambió su estado
  if (antes && antes.estado !== estado) {
    const ahora = ahoraLima();
    const [afectados] = await db.query(
      `SELECT DISTINCT usuario_id FROM reservas
       WHERE cancha_id = ? AND (fecha > ? OR (fecha = ? AND hora > ?))`,
      [c.id, ahora.fecha, ahora.fecha, ahora.hora]
    );
    const disponible = estado === 'disponible';
    await notificar(db, afectados.map((a) => a.usuario_id), {
      tipo: disponible ? 'cancha_disponible' : 'cancha_estado',
      titulo: disponible ? `${c.nombre} vuelve a estar disponible` : `${c.nombre} ${estado === 'mantenimiento' ? 'está en mantenimiento' : 'está inhabilitada'}`,
      mensaje: disponible
        ? 'Tu reserva en esta cancha sigue en pie.'
        : `${c.aviso ? c.aviso + '. ' : ''}Tienes una reserva ahí: revisa o cámbiala a otra cancha.`,
    });
  }
  res.json(c);
});

module.exports = router;
