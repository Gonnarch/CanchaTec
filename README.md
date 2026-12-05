# CanchaTec — Reservas del polideportivo Tecsup

Sistema de reservas para las 2 canchas sintéticas y la losa deportiva de Tecsup.
Lab 16 — Desarrollo de Aplicaciones Web Avanzado (C24 sección A).

- **Frontend:** Next.js (App Router) + Tailwind → Vercel
- **Backend:** Express 5 + JWT + bcrypt → Render
- **Base de datos:** MySQL → Railway

## Reglas del negocio

| Regla | Dónde se valida |
|---|---|
| Solo correos `@tecsup.edu.pe` pueden registrarse | `routes/auth.js` (zod) |
| Turnos de 1 hora, de 10:00 a 20:00 (último 19:00-20:00) | `utils/tiempo.js` + `CHECK` en BD |
| Domingos sin atención | `utils/tiempo.js` |
| Máximo 1 reserva por día por usuario | índice `UNIQUE (usuario_id, fecha)` |
| Un turno no se puede reservar dos veces | índice `UNIQUE (cancha_id, fecha, hora)` |
| Editar / eliminar solo antes de que empiece el turno | `routes/reservas.js` |
| No se reserva una cancha en mantenimiento o inhabilitada | `routes/reservas.js` |
| Un alumno reporta a quien sigue jugando cuando su turno ya terminó | `routes/reportes.js` |
| El encargado confirma el reporte → +1 strike | `routes/reportes.js` (transacción) |
| 3 strikes → bloqueado 7 días y se liberan sus reservas futuras | `routes/reportes.js` |
| Horas calculadas en hora de Lima aunque el servidor esté en UTC | `utils/tiempo.js` |

## Roles

- **estudiante:** ve todas las reservas, reserva, edita (cambia cancha/día/hora), elimina la suya y reporta.
- **encargado:** cambia el estado de las canchas con aviso, revisa reportes (confirma/rechaza strikes), anula reservas, reinicia strikes y ve estadísticas.

## Correr en local

```bash
# Backend
cd backend
cp .env.example .env      # completar DATABASE_URL y JWT_SECRET
npm install
npm run db:init           # crea tablas, 3 canchas y el encargado
npm run dev               # http://localhost:4000

# Frontend
cd ../frontend
cp .env.example .env.local
npm install
npm run dev               # http://localhost:3000
```

## Despliegue

### 1. Base de datos — Railway
1. New Project → **Database → MySQL**.
2. En la pestaña *Variables* copia **`MYSQL_PUBLIC_URL`** (empieza con `mysql://...proxy.rlwy.net:...`).

### 2. Backend — Render
1. New → **Web Service** → conecta el repo `CanchaTec`.
2. **Root Directory:** `backend`
3. **Build Command:** `npm install && npm run db:init`
4. **Start Command:** `npm start`
5. Variables de entorno:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | el `MYSQL_PUBLIC_URL` de Railway |
| `JWT_SECRET` | una cadena larga aleatoria |
| `FRONTEND_URL` | la URL de Vercel (ej. `https://canchatec.vercel.app`) |
| `EMAIL_DOMAIN` | `tecsup.edu.pe` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | cuenta del encargado |
| `MODO_DEMO` | `true` solo para la exposición (permite reportar sin esperar que termine el turno) |

6. Prueba: `https://TU-API.onrender.com/api/health` → `{"ok":true,...}`

### 3. Frontend — Vercel
1. Add New → Project → repo `CanchaTec`.
2. **Root Directory:** `frontend`
3. Variables:

| Variable | Valor |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://TU-API.onrender.com` (sin `/` al final) |
| `NEXT_PUBLIC_MODO_DEMO` | `true` para la expo, si no `false` |

4. Deploy. Copia la URL final y ponla en `FRONTEND_URL` de Render (luego *Manual Deploy* para que tome el cambio).

> El plan gratis de Render se duerme tras 15 min sin uso: abre `/api/health` unos minutos antes de exponer.

## Endpoints

| Método | Ruta | Rol |
|---|---|---|
| POST | `/api/auth/register` | público |
| POST | `/api/auth/login` | público |
| GET | `/api/auth/me` | logueado |
| GET | `/api/canchas` | logueado |
| PATCH | `/api/canchas/:id` | encargado |
| GET | `/api/reservas?fecha=YYYY-MM-DD` | logueado |
| GET | `/api/reservas/mias` | logueado |
| POST | `/api/reservas` | estudiante |
| PUT | `/api/reservas/:id` | estudiante (dueño) |
| DELETE | `/api/reservas/:id` | dueño o encargado |
| POST | `/api/reportes` | estudiante |
| GET | `/api/reportes?estado=pendiente` | encargado |
| PATCH | `/api/reportes/:id` | encargado |
| GET | `/api/usuarios` | encargado |
| PATCH | `/api/usuarios/:id/desbloquear` | encargado |
| GET | `/api/stats` | encargado |
| GET | `/api/notificaciones` | logueado |
| PATCH | `/api/notificaciones/leer-todas` | logueado |
| PATCH | `/api/notificaciones/:id/leer` | logueado |

## Seguridad aplicada
- Contraseñas con **bcrypt**, sesiones con **JWT** enviado en `Authorization: Bearer`.
- Middlewares `requireAuth` y `requireRol` en cada ruta privada.
- **helmet**, **CORS** limitado a la URL del frontend, **rate limit** en login/registro.
- Validación de entradas con **zod**; consultas parametrizadas (sin inyección SQL).
- Secretos solo en variables de entorno (`.env` no se sube).
