import { Router } from 'express';
import crypto from 'node:crypto';
import { getDb } from '../db/connection.js';
import { HttpError } from '../middlewares/errorHandler.js';

const router = Router();

const VALID_TYPES = new Set(['INUNDACION', 'HUAICO', 'VIA_BLOQUEADA', 'RIESGO_DESBORDE']);
const VALID_SEVERITIES = new Set(['BAJA', 'MEDIA', 'CRITICA']);
const VALID_STATUSES = new Set(['REPORTADO', 'CONFIRMADO', 'ATENDIDO']);

function nowLocalTimestamp() {
  const date = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function validateIncidentInput(body) {
  if (!body || typeof body !== 'object') {
    throw new HttpError(400, 'Cuerpo JSON inválido');
  }

  const { type, severity, zone, description, latitude, longitude, photo_base64 } = body;

  if (!VALID_TYPES.has(type)) {
    throw new HttpError(400, 'Tipo de incidente inválido', { allowed: [...VALID_TYPES] });
  }
  if (!VALID_SEVERITIES.has(severity)) {
    throw new HttpError(400, 'Severidad inválida', { allowed: [...VALID_SEVERITIES] });
  }
  if (typeof zone !== 'string' || zone.trim().length < 2) {
    throw new HttpError(400, 'La zona o referencia es obligatoria');
  }
  if (typeof description !== 'string' || description.trim().length < 4) {
    throw new HttpError(400, 'La descripción breve es obligatoria (mínimo 4 caracteres)');
  }

  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new HttpError(400, 'Latitud inválida');
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new HttpError(400, 'Longitud inválida');
  }

  if (photo_base64 !== undefined && photo_base64 !== null && typeof photo_base64 !== 'string') {
    throw new HttpError(400, 'Formato de imagen inválido');
  }

  const clientUuid =
    typeof body.client_uuid === 'string' && body.client_uuid.trim().length > 0
      ? body.client_uuid.trim()
      : crypto.randomUUID();

  return {
    client_uuid: clientUuid,
    type,
    severity,
    zone: zone.trim(),
    description: description.trim(),
    latitude: lat,
    longitude: lng,
    photo_base64: photo_base64 || null,
    created_at:
      typeof body.created_at === 'string' && body.created_at.trim().length > 0
        ? body.created_at.trim()
        : nowLocalTimestamp()
  };
}

function insertOrGetIncident(db, payload) {
  const existing = db
    .prepare('SELECT * FROM incidents WHERE client_uuid = ?')
    .get(payload.client_uuid);

  if (existing) {
    return { item: existing, created: false };
  }

  const ts = payload.created_at || nowLocalTimestamp();
  const result = db
    .prepare(`
      INSERT INTO incidents (
        client_uuid, type, severity, status, zone, description,
        latitude, longitude, photo_base64, confirmations_count, created_at, updated_at
      ) VALUES (?, ?, ?, 'REPORTADO', ?, ?, ?, ?, ?, 0, ?, ?)
    `)
    .run(
      payload.client_uuid,
      payload.type,
      payload.severity,
      payload.zone,
      payload.description,
      payload.latitude,
      payload.longitude,
      payload.photo_base64,
      ts,
      nowLocalTimestamp()
    );

  const inserted = db
    .prepare('SELECT * FROM incidents WHERE id = ?')
    .get(Number(result.lastInsertRowid));

  return { item: inserted, created: true };
}

router.get('/', (req, res, next) => {
  try {
    const db = getDb();
    const { type, severity, status } = req.query;

    const conditions = [];
    const params = [];

    if (type) {
      if (!VALID_TYPES.has(type)) {
        throw new HttpError(400, 'Filtro type inválido');
      }
      conditions.push('type = ?');
      params.push(type);
    }
    if (severity) {
      if (!VALID_SEVERITIES.has(severity)) {
        throw new HttpError(400, 'Filtro severity inválido');
      }
      conditions.push('severity = ?');
      params.push(severity);
    }
    if (status) {
      if (!VALID_STATUSES.has(status)) {
        throw new HttpError(400, 'Filtro status inválido');
      }
      conditions.push('status = ?');
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const items = db
      .prepare(`SELECT * FROM incidents ${whereClause} ORDER BY datetime(created_at) DESC, id DESC`)
      .all(...params);

    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/', (req, res, next) => {
  try {
    const db = getDb();
    const payload = validateIncidentInput(req.body);
    const { item, created } = insertOrGetIncident(db, payload);

    res.status(created ? 201 : 200).json({ item, deduplicated: !created });
  } catch (err) {
    next(err);
  }
});

router.post('/sync', (req, res, next) => {
  const db = getDb();
  try {
    const reports = req.body?.reports;
    if (!Array.isArray(reports)) {
      throw new HttpError(400, 'Se esperaba un arreglo "reports"');
    }

    const validatedReports = reports.map((r) => validateIncidentInput(r));
    const syncedUuids = [];
    const items = [];

    db.exec('BEGIN');
    try {
      for (const report of validatedReports) {
        const { item } = insertOrGetIncident(db, report);
        syncedUuids.push(item.client_uuid);
        items.push(item);
      }
      db.exec('COMMIT');
    } catch (innerErr) {
      db.exec('ROLLBACK');
      throw innerErr;
    }

    res.json({ synced_uuids: syncedUuids, items });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/confirm', (req, res, next) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new HttpError(400, 'ID de incidente inválido');
    }

    const incident = db.prepare('SELECT * FROM incidents WHERE id = ?').get(id);
    if (!incident) {
      throw new HttpError(404, 'Incidente no encontrado');
    }

    const deviceId =
      typeof req.body?.device_id === 'string' && req.body.device_id.trim().length > 0
        ? req.body.device_id.trim()
        : 'web-client';

    const now = nowLocalTimestamp();
    const nextCount = incident.confirmations_count + 1;
    const shouldAutoConfirm = incident.status === 'REPORTADO' && nextCount >= 3;
    const nextStatus = shouldAutoConfirm ? 'CONFIRMADO' : incident.status;

    db.exec('BEGIN');
    try {
      db.prepare(
        'INSERT INTO incident_confirmations (incident_id, device_id, created_at) VALUES (?, ?, ?)'
      ).run(id, deviceId, now);

      db.prepare(
        'UPDATE incidents SET confirmations_count = ?, status = ?, updated_at = ? WHERE id = ?'
      ).run(nextCount, nextStatus, now, id);

      db.exec('COMMIT');
    } catch (innerErr) {
      db.exec('ROLLBACK');
      throw innerErr;
    }

    const updated = db.prepare('SELECT * FROM incidents WHERE id = ?').get(id);
    res.json({
      item: {
        ...updated,
        auto_confirmed: shouldAutoConfirm
      }
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', (req, res, next) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new HttpError(400, 'ID de incidente inválido');
    }

    const status = req.body?.status;
    if (!VALID_STATUSES.has(status)) {
      throw new HttpError(400, 'Estado inválido', { allowed: [...VALID_STATUSES] });
    }

    const incident = db.prepare('SELECT * FROM incidents WHERE id = ?').get(id);
    if (!incident) {
      throw new HttpError(404, 'Incidente no encontrado');
    }

    const now = nowLocalTimestamp();
    db.prepare('UPDATE incidents SET status = ?, updated_at = ? WHERE id = ?').run(status, now, id);
    const updated = db.prepare('SELECT * FROM incidents WHERE id = ?').get(id);

    res.json({ item: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
