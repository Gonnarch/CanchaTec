-- CanchaTec - Reservas del polideportivo Tecsup

CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  codigo VARCHAR(20) NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  rol ENUM('estudiante','encargado') NOT NULL DEFAULT 'estudiante',
  strikes TINYINT NOT NULL DEFAULT 0,
  bloqueado_hasta DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS canchas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(60) NOT NULL,
  tipo ENUM('sintetica','losa') NOT NULL,
  estado ENUM('disponible','mantenimiento','inhabilitada') NOT NULL DEFAULT 'disponible',
  aviso VARCHAR(200) NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reservas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  cancha_id INT NOT NULL,
  fecha DATE NOT NULL,
  hora TINYINT NOT NULL,            -- hora de inicio (10..19), dura 1 hora
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_cancha_turno (cancha_id, fecha, hora),   -- no se cruzan reservas
  UNIQUE KEY uq_usuario_dia (usuario_id, fecha),         -- 1 reserva por dia
  CONSTRAINT fk_res_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  CONSTRAINT fk_res_cancha FOREIGN KEY (cancha_id) REFERENCES canchas(id),
  CONSTRAINT chk_hora CHECK (hora BETWEEN 10 AND 19)
);

CREATE TABLE IF NOT EXISTS reportes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reserva_id INT NOT NULL,
  reportado_por INT NOT NULL,
  motivo VARCHAR(255) NOT NULL,
  estado ENUM('pendiente','confirmado','rechazado') NOT NULL DEFAULT 'pendiente',
  revisado_por INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  revisado_at DATETIME NULL,
  UNIQUE KEY uq_reporte (reserva_id, reportado_por),
  CONSTRAINT fk_rep_reserva FOREIGN KEY (reserva_id) REFERENCES reservas(id) ON DELETE CASCADE,
  CONSTRAINT fk_rep_autor FOREIGN KEY (reportado_por) REFERENCES usuarios(id) ON DELETE CASCADE,
  CONSTRAINT fk_rep_revisor FOREIGN KEY (revisado_por) REFERENCES usuarios(id) ON DELETE SET NULL
);

-- Avisos para cada usuario (campanita). clave evita duplicar recordatorios automáticos
CREATE TABLE IF NOT EXISTS notificaciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  tipo VARCHAR(30) NOT NULL,
  titulo VARCHAR(120) NOT NULL,
  mensaje VARCHAR(255) NOT NULL,
  clave VARCHAR(60) NULL,
  leida TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,            -- en UTC
  UNIQUE KEY uq_notif_clave (usuario_id, clave),
  KEY idx_notif_usuario (usuario_id, id),
  CONSTRAINT fk_notif_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);
