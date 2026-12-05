// Crea las tablas y los datos iniciales: 3 canchas + cuenta del encargado.
// Uso: npm run db:init  (lee el .env)
require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('../src/config/db');

async function main() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const sentencias = sql
    .split(';')
    .map((s) => s.replace(/--.*$/gm, '').trim())
    .filter(Boolean);
  for (const s of sentencias) await db.query(s);
  console.log('Tablas listas');

  const [[{ n }]] = await db.query('SELECT COUNT(*) AS n FROM canchas');
  if (n === 0) {
    await db.query(
      `INSERT INTO canchas (nombre, tipo) VALUES
       ('Cancha Sintética 1', 'sintetica'),
       ('Cancha Sintética 2', 'sintetica'),
       ('Losa Deportiva', 'losa')`
    );
    console.log('Canchas creadas');
  }

  const email = (process.env.ADMIN_EMAIL || 'encargado@tecsup.edu.pe').toLowerCase();
  const [existe] = await db.query('SELECT id FROM usuarios WHERE email = ?', [email]);
  if (!existe.length) {
    const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Encargado123*', 10);
    await db.query(
      `INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES (?, ?, ?, 'encargado')`,
      [process.env.ADMIN_NOMBRE || 'Encargado Polideportivo', email, hash]
    );
    console.log(`Encargado creado: ${email}`);
  }
  await db.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
