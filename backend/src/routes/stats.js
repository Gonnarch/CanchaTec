const router = require('express').Router();
const db = require('../config/db');
const { requireAuth, requireRol } = require('../middleware/auth');
const { ahoraLima, sumarDias } = require('../utils/tiempo');

// Estadísticas simples para los gráficos del panel del encargado (últimos 30 días + próximos 7)
router.get('/', requireAuth, requireRol('encargado'), async (req, res) => {
  const hoy = ahoraLima().fecha;
  const desde = sumarDias(hoy, -30);
  const hasta = sumarDias(hoy, 7);

  const [porCancha] = await db.query(
    `SELECT c.nombre AS cancha, COUNT(r.id) AS total
     FROM canchas c LEFT JOIN reservas r ON r.cancha_id = c.id AND r.fecha BETWEEN ? AND ?
     GROUP BY c.id ORDER BY c.id`,
    [desde, hasta]
  );
  const [porHora] = await db.query(
    `SELECT hora, COUNT(*) AS total FROM reservas WHERE fecha BETWEEN ? AND ? GROUP BY hora ORDER BY hora`,
    [desde, hasta]
  );
  const [[totales]] = await db.query(
    `SELECT
       (SELECT COUNT(*) FROM reservas WHERE fecha = ?) AS reservasHoy,
       (SELECT COUNT(*) FROM reportes WHERE estado = 'pendiente') AS reportesPendientes,
       (SELECT COUNT(*) FROM usuarios WHERE bloqueado_hasta > UTC_TIMESTAMP()) AS bloqueados,
       (SELECT COUNT(*) FROM usuarios WHERE rol = 'estudiante') AS estudiantes`,
    [hoy]
  );

  const horas = Array.from({ length: 10 }, (_, i) => 10 + i).map((h) => ({
    hora: `${h}:00`,
    total: Number(porHora.find((x) => x.hora === h)?.total || 0),
  }));

  res.json({
    totales: Object.fromEntries(Object.entries(totales).map(([k, v]) => [k, Number(v)])),
    porCancha: porCancha.map((x) => ({ cancha: x.cancha, total: Number(x.total) })),
    porHora: horas,
  });
});

module.exports = router;
