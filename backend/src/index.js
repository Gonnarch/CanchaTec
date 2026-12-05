require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { ZodError } = require('zod');
const db = require('./config/db');
const { ahoraLima } = require('./utils/tiempo');

for (const v of ['JWT_SECRET']) {
  if (!process.env[v]) {
    console.error(`Falta la variable de entorno ${v}`);
    process.exit(1);
  }
}

const app = express();
app.set('trust proxy', 1); // Render está detrás de un proxy (necesario para rate-limit)

const origenes = (process.env.FRONTEND_URL || 'http://localhost:3000').split(',').map((s) => s.trim());
app.use(helmet());
app.use(cors({ origin: origenes }));
app.use(express.json({ limit: '50kb' }));

app.get('/api/health', async (req, res) => {
  await db.query('SELECT 1');
  res.json({ ok: true, horaLima: ahoraLima() });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/canchas', require('./routes/canchas'));
app.use('/api/reservas', require('./routes/reservas'));
app.use('/api/reportes', require('./routes/reportes'));
app.use('/api/usuarios', require('./routes/usuarios'));
app.use('/api/stats', require('./routes/stats'));
app.use('/api/notificaciones', require('./routes/notificaciones'));

app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// Manejador central de errores (Express 5 captura los errores de funciones async)
app.use((err, req, res, next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: err.issues[0]?.message || 'Datos inválidos' });
  }
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`API CanchaTec en puerto ${PORT}`));
