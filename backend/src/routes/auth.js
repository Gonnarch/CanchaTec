const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { estadoUsuario } = require('../utils/bloqueo');

const dominio = (process.env.EMAIL_DOMAIN || 'tecsup.edu.pe').toLowerCase();

// Evita fuerza bruta en login/registro
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

const registroSchema = z.object({
  nombre: z.string().trim().min(3, 'Nombre muy corto').max(100),
  email: z.string().trim().toLowerCase().email('Correo inválido')
    .refine((e) => e.endsWith('@' + dominio), `Usa tu correo @${dominio}`),
  codigo: z.string().trim().max(20).optional().or(z.literal('')),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(72),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo inválido'),
  password: z.string().min(1, 'Ingresa tu contraseña'),
});

function firmar(u) {
  return jwt.sign({ id: u.id, rol: u.rol, nombre: u.nombre }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });
}

router.post('/register', limiter, async (req, res) => {
  const data = registroSchema.parse(req.body);
  const [existe] = await db.query(
    'SELECT id FROM usuarios WHERE email = ? OR (codigo IS NOT NULL AND codigo = ?)',
    [data.email, data.codigo || null]
  );
  if (existe.length) return res.status(409).json({ error: 'El correo o código ya está registrado' });

  const hash = await bcrypt.hash(data.password, 10);
  const [r] = await db.query(
    'INSERT INTO usuarios (nombre, email, codigo, password_hash) VALUES (?, ?, ?, ?)',
    [data.nombre, data.email, data.codigo || null, hash]
  );
  const usuario = await estadoUsuario(db, r.insertId);
  res.status(201).json({ token: firmar(usuario), usuario });
});

router.post('/login', limiter, async (req, res) => {
  const data = loginSchema.parse(req.body);
  const [[u]] = await db.query('SELECT id, password_hash FROM usuarios WHERE email = ?', [data.email]);
  // Mismo mensaje para correo o clave incorrecta (no revelamos cuál falló)
  if (!u || !(await bcrypt.compare(data.password, u.password_hash))) {
    return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
  }
  const usuario = await estadoUsuario(db, u.id);
  res.json({ token: firmar(usuario), usuario });
});

router.get('/me', requireAuth, async (req, res) => {
  const usuario = await estadoUsuario(db, req.user.id);
  if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
  res.json(usuario);
});

module.exports = router;
