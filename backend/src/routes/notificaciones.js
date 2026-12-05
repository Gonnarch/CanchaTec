const router = require('express').Router();
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { generarRecordatorios } = require('../utils/notificar');

router.use(requireAuth);

// Últimas notificaciones del usuario + cantidad sin leer
router.get('/', async (req, res) => {
  if (req.user.rol === 'estudiante') await generarRecordatorios(db, req.user.id);
  const [rows] = await db.query(
    `SELECT id, tipo, titulo, mensaje, leida, created_at FROM notificaciones
     WHERE usuario_id = ? ORDER BY id DESC LIMIT 30`,
    [req.user.id]
  );
  const [[{ n }]] = await db.query('SELECT COUNT(*) AS n FROM notificaciones WHERE usuario_id = ? AND leida = 0', [
    req.user.id,
  ]);
  res.json({
    noLeidas: n,
    items: rows.map((r) => ({ ...r, leida: !!r.leida, created_at: r.created_at.replace(' ', 'T') + 'Z' })),
  });
});

router.patch('/leer-todas', async (req, res) => {
  await db.query('UPDATE notificaciones SET leida = 1 WHERE usuario_id = ? AND leida = 0', [req.user.id]);
  res.json({ ok: true });
});

router.patch('/:id/leer', async (req, res) => {
  await db.query('UPDATE notificaciones SET leida = 1 WHERE id = ? AND usuario_id = ?', [req.params.id, req.user.id]);
  res.json({ ok: true });
});

module.exports = router;
