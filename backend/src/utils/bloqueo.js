// Regla de strikes: 3 reportes confirmados => bloqueado 7 días.
// Las fechas de bloqueo se guardan en UTC.
const MAX_STRIKES = 3;
const DIAS_BLOQUEO = 7;

// Si el bloqueo ya venció, limpia strikes. Devuelve el estado actual del usuario.
async function estadoUsuario(db, usuarioId) {
  await db.query(
    `UPDATE usuarios SET strikes = 0, bloqueado_hasta = NULL
     WHERE id = ? AND bloqueado_hasta IS NOT NULL AND bloqueado_hasta <= UTC_TIMESTAMP()`,
    [usuarioId]
  );
  const [[u]] = await db.query(
    'SELECT id, nombre, email, codigo, rol, strikes, bloqueado_hasta FROM usuarios WHERE id = ?',
    [usuarioId]
  );
  if (!u) return null;
  return formatearUsuario(u);
}

function formatearUsuario(u) {
  return {
    id: u.id,
    nombre: u.nombre,
    email: u.email,
    codigo: u.codigo,
    rol: u.rol,
    strikes: u.strikes,
    bloqueado: !!u.bloqueado_hasta,
    bloqueadoHasta: u.bloqueado_hasta ? u.bloqueado_hasta.replace(' ', 'T') + 'Z' : null,
  };
}

module.exports = { MAX_STRIKES, DIAS_BLOQUEO, estadoUsuario, formatearUsuario };
