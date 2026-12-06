import { Router } from 'express';
import { getDb } from '../db/connection.js';
import { HttpError } from '../middlewares/errorHandler.js';

const router = Router();

const VALID_POST_TYPES = new Set(['DEMANDA', 'OFERTA']);
const CATEGORIES_BY_TYPE = {
  DEMANDA: new Set(['AGUA', 'VIVERES', 'ABRIGO', 'EVACUACION', 'RESCATE']),
  OFERTA: new Set(['TRANSPORTE', 'ACOPIO', 'VOLUNTARIOS', 'INSUMOS'])
};
const VALID_STATUSES = new Set(['ABIERTO', 'EN_COORDINACION', 'ATENDIDO']);

function nowLocalTimestamp() {
  const date = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

router.get('/', (req, res, next) => {
  try {
    const db = getDb();
    const { post_type, status, category } = req.query;

    const conditions = [];
    const params = [];

    if (post_type) {
      if (!VALID_POST_TYPES.has(post_type)) {
        throw new HttpError(400, 'Filtro post_type inválido');
      }
      conditions.push('post_type = ?');
      params.push(post_type);
    }
    if (status) {
      if (!VALID_STATUSES.has(status)) {
        throw new HttpError(400, 'Filtro status inválido');
      }
      conditions.push('status = ?');
      params.push(status);
    }
    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const items = db
      .prepare(`SELECT * FROM help_posts ${whereClause} ORDER BY datetime(created_at) DESC, id DESC`)
      .all(...params);

    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/', (req, res, next) => {
  try {
    const db = getDb();
    const body = req.body;
    if (!body || typeof body !== 'object') {
      throw new HttpError(400, 'Cuerpo JSON inválido');
    }

    const { post_type, category, title, description, zone, contact_name, contact_phone } = body;

    if (!VALID_POST_TYPES.has(post_type)) {
      throw new HttpError(400, 'post_type inválido', { allowed: [...VALID_POST_TYPES] });
    }
    if (!CATEGORIES_BY_TYPE[post_type].has(category)) {
      throw new HttpError(400, `Categoría inválida para ${post_type}`, {
        allowed: [...CATEGORIES_BY_TYPE[post_type]]
      });
    }
    if (typeof title !== 'string' || title.trim().length < 4) {
      throw new HttpError(400, 'El título es obligatorio (mínimo 4 caracteres)');
    }
    if (typeof description !== 'string' || description.trim().length < 4) {
      throw new HttpError(400, 'La descripción es obligatoria (mínimo 4 caracteres)');
    }
    if (typeof zone !== 'string' || zone.trim().length < 2) {
      throw new HttpError(400, 'La zona o referencia es obligatoria');
    }
    if (typeof contact_name !== 'string' || contact_name.trim().length < 2) {
      throw new HttpError(400, 'El nombre de contacto es obligatorio');
    }
    if (typeof contact_phone !== 'string' || contact_phone.trim().length < 6) {
      throw new HttpError(400, 'El teléfono o WhatsApp es obligatorio');
    }

    const now = nowLocalTimestamp();
    const result = db
      .prepare(`
        INSERT INTO help_posts (
          post_type, category, title, description, zone,
          contact_name, contact_phone, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'ABIERTO', ?, ?)
      `)
      .run(
        post_type,
        category,
        title.trim(),
        description.trim(),
        zone.trim(),
        contact_name.trim(),
        contact_phone.trim(),
        now,
        now
      );

    const item = db
      .prepare('SELECT * FROM help_posts WHERE id = ?')
      .get(Number(result.lastInsertRowid));

    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', (req, res, next) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new HttpError(400, 'ID de publicación inválido');
    }

    const status = req.body?.status;
    if (!VALID_STATUSES.has(status)) {
      throw new HttpError(400, 'Estado inválido', { allowed: [...VALID_STATUSES] });
    }

    const post = db.prepare('SELECT * FROM help_posts WHERE id = ?').get(id);
    if (!post) {
      throw new HttpError(404, 'Publicación de ayuda no encontrada');
    }

    const now = nowLocalTimestamp();
    db.prepare('UPDATE help_posts SET status = ?, updated_at = ? WHERE id = ?').run(status, now, id);
    const updated = db.prepare('SELECT * FROM help_posts WHERE id = ?').get(id);

    res.json({ item: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
