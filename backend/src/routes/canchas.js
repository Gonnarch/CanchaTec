const router = require('express').Router();
const { z } = require('zod');
const db = require('../config/db');
const { requireAuth, requireRol } = require('../middleware/auth');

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
  const [r] = await db.query('UPDATE canchas SET estado = ?, aviso = ? WHERE id = ?', [
    estado,
    estado === 'disponible' ? null : aviso || null,
    req.params.id,
  ]);
  if (!r.affectedRows) return res.status(404).json({ error: 'Cancha no encontrada' });
  const [[c]] = await db.query('SELECT id, nombre, tipo, estado, aviso, updated_at FROM canchas WHERE id = ?', [req.params.id]);
  res.json(c);
});

module.exports = router;
