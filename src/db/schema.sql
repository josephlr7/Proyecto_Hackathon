-- Esquema SQL compatible con SQLite (y adaptable a PostgreSQL/MySQL)
-- Plataforma Comunitaria Fenómeno El Niño - Trujillo / La Libertad

CREATE TABLE IF NOT EXISTS incidents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_uuid TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL CHECK (type IN ('INUNDACION', 'HUAICO', 'VIA_BLOQUEADA', 'RIESGO_DESBORDE')),
    severity TEXT NOT NULL CHECK (severity IN ('BAJA', 'MEDIA', 'CRITICA')),
    status TEXT NOT NULL DEFAULT 'REPORTADO' CHECK (status IN ('REPORTADO', 'CONFIRMADO', 'ATENDIDO')),
    zone TEXT NOT NULL,
    description TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    photo_base64 TEXT,
    confirmations_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS incident_confirmations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    incident_id INTEGER NOT NULL,
    device_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS help_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_type TEXT NOT NULL CHECK (post_type IN ('DEMANDA', 'OFERTA')),
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    zone TEXT NOT NULL,
    contact_name TEXT NOT NULL,
    contact_phone TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ABIERTO' CHECK (status IN ('ABIERTO', 'EN_COORDINACION', 'ATENDIDO')),
    created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
CREATE INDEX IF NOT EXISTS idx_incidents_severity ON incidents(severity);
CREATE INDEX IF NOT EXISTS idx_incidents_type ON incidents(type);
CREATE INDEX IF NOT EXISTS idx_help_posts_type_status ON help_posts(post_type, status);
