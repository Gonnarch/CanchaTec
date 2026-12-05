const router = require('express').Router();
const { z } = require('zod');
const db = require('../config/db');
const { requireAuth, requireRol } = require('../middleware/auth');
const { MAX_STRIKES, DIAS_BLOQUEO } = require('../utils/bloqueo');
const { turnoTerminado, ahoraLima } = require('../utils/tiempo');

const MODO_DEMO = process.env.MODO_DEMO === 'true';

// Un estudiante reporta a un grupo que sigue jugando después de su turno
router.post('/', requireAuth, requireRol('estudiante'), async (req, res) => {
  const { reserva_id, motivo } = z.object({
    reserva_id: z.coerce.number().int().positive(),
    motivo: z.string().trim().min(5, 'Describe brevemente el problema').max(255),
  }).parse(req.body);

  const [[reserva]] = await db.query('SELECT * FROM reservas WHERE id = ?', [reserva_id]);
  if (!reserva) return res.status(404).json({ error: 'Reserva no encontrada' });
  if (reserva.usuario_id === req.user.id) return res.status(400).json({ error: 'No puedes reportar tu propia reserva' });
  // Solo se reporta cuando su turno ya terminó y es del mismo día (en MODO_DEMO se salta para la expo)
  if (!MODO_DEMO) {
    if (!turnoTerminado(reserva.fecha, reserva.hora)) {
      return res.status(400).json({ error: 'Solo puedes reportar cuando el turno ya terminó' });
    }
    if (reserva.fecha !== ahoraLima().fecha) {
      return res.status(400).json({ error: 'Solo puedes reportar turnos del día de hoy' });
    }
  }
  try {
    const [r] = await db.query('INSERT INTO reportes (reserva_id, reportado_por, motivo) VALUES (?, ?, ?)', [
      reserva_id, req.user.id, motivo,
    ]);
    res.status(201).json({ id: r.insertId, mensaje: 'Reporte enviado al encargado' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Ya reportaste esta reserva' });
    throw err;
  }
});

// Bandeja del encargado
router.get('/', requireAuth, requireRol('encargado'), async (req, res) => {
  const estado = z.enum(['pendiente', 'confirmado', 'rechazado']).optional().parse(req.query.estado);
  const [rows] = await db.query(
    `SELECT rp.id, rp.motivo, rp.estado, rp.created_at,
            r.id AS reserva_id, r.fecha, r.hora, c.nombre AS cancha,
            u.id AS reportado_id, u.nombre AS reportado, u.codigo AS reportado_codigo, u.strikes,
            a.nombre AS autor
     FROM reportes rp
     JOIN reservas r ON r.id = rp.reserva_id
     JOIN canchas c ON c.id = r.cancha_id
     JOIN usuarios u ON u.id = r.usuario_id
     JOIN usuarios a ON a.id = rp.reportado_por
     ${estado ? 'WHERE rp.estado = ?' : ''}
     ORDER BY rp.created_at DESC LIMIT 100`,
    estado ? [estado] : []
  );
  res.json(rows);
});

// Confirmar => +1 strike al dueño de la reserva. Con 3 strikes, bloqueado 7 días.
router.patch('/:id', requireAuth, requireRol('encargado'), async (req, res) => {
  const { accion } = z.object({ accion: z.enum(['confirmar', 'rechazar']) }).parse(req.body);
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[rep]] = await conn.query(
      `SELECT rp.id, rp.estado, r.usuario_id, r.id AS reserva_id
       FROM reportes rp JOIN reservas r ON r.id = rp.reserva_id
       WHERE rp.id = ? FOR UPDATE`,
      [req.params.id]
    );
    if (!rep) {
      await conn.rollback();
      return res.status(404).json({ error: 'Reporte no encontrado' });
    }
    if (rep.estado !== 'pendiente') {
      await conn.rollback();
      return res.status(409).json({ error: 'Este reporte ya fue revisado' });
    }

    let resultado = { estado: accion === 'confirmar' ? 'confirmado' : 'rechazado' };

    if (accion === 'confirmar') {
      // Los demás reportes pendientes de la misma reserva se cierran: 1 reserva = máximo 1 strike
      await conn.query(
        `UPDATE reportes SET estado = 'confirmado', revisado_por = ?, revisado_at = UTC_TIMESTAMP()
         WHERE reserva_id = ? AND estado = 'pendiente'`,
        [req.user.id, rep.reserva_id]
      );
      await conn.query('UPDATE usuarios SET strikes = LEAST(strikes + 1, ?) WHERE id = ?', [MAX_STRIKES, rep.usuario_id]);
      const [[u]] = await conn.query('SELECT strikes FROM usuarios WHERE id = ?', [rep.usuario_id]);
      resultado.strikes = u.strikes;
      if (u.strikes >= MAX_STRIKES) {
        await conn.query(
          'UPDATE usuarios SET bloqueado_hasta = UTC_TIMESTAMP() + INTERVAL ? DAY WHERE id = ?',
          [DIAS_BLOQUEO, rep.usuario_id]
        );
        // Libera sus reservas futuras para que otros las usen
        const hoy = ahoraLima().fecha;
        await conn.query(
          'DELETE FROM reservas WHERE usuario_id = ? AND fecha > ? AND id NOT IN (SELECT reserva_id FROM reportes)',
          [rep.usuario_id, hoy]
        );
        resultado.bloqueado = true;
      }
    } else {
      await conn.query(
        `UPDATE reportes SET estado = 'rechazado', revisado_por = ?, revisado_at = UTC_TIMESTAMP() WHERE id = ?`,
        [req.user.id, rep.id]
      );
    }

    await conn.commit();
    res.json(resultado);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

module.exports = router;
