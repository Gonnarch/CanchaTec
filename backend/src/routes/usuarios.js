const router = require('express').Router();
const db = require('../config/db');
const { requireAuth, requireRol } = require('../middleware/auth');
const { formatearUsuario } = require('../utils/bloqueo');
const { notificar } = require('../utils/notificar');

router.use(requireAuth, requireRol('encargado'));

// Lista de estudiantes con sus strikes
router.get('/', async (req, res) => {
  // Limpia bloqueos vencidos antes de listar
  await db.query(
    `UPDATE usuarios SET strikes = 0, bloqueado_hasta = NULL
     WHERE bloqueado_hasta IS NOT NULL AND bloqueado_hasta <= UTC_TIMESTAMP()`
  );
  const [rows] = await db.query(
    `SELECT id, nombre, email, codigo, rol, strikes, bloqueado_hasta FROM usuarios
     WHERE rol = 'estudiante' ORDER BY bloqueado_hasta IS NULL, strikes DESC, nombre`
  );
  res.json(rows.map(formatearUsuario));
});

// El encargado puede levantar un bloqueo antes de tiempo
router.patch('/:id/desbloquear', async (req, res) => {
  const [r] = await db.query(
    `UPDATE usuarios SET strikes = 0, bloqueado_hasta = NULL WHERE id = ? AND rol = 'estudiante'`,
    [req.params.id]
  );
  if (!r.affectedRows) return res.status(404).json({ error: 'Estudiante no encontrado' });
  await notificar(db, Number(req.params.id), {
    tipo: 'desbloqueo',
    titulo: 'Tus strikes se reiniciaron',
    mensaje: 'El encargado reinició tus strikes. Ya puedes reservar con normalidad.',
  });
  res.json({ ok: true });
});

module.exports = router;
