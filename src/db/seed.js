import { getDb } from './connection.js';

const SEED_INCIDENTS = [
  {
    client_uuid: 'seed-inc-001',
    type: 'HUAICO',
    severity: 'CRITICA',
    status: 'REPORTADO',
    zone: 'El Porvenir - Quebrada San Ildefonso',
    description:
      'Flujo activo de lodo y piedras desciende por la calle Hipólito Unanue. El agua está ingresando a las viviendas de la parte baja.',
    latitude: -8.0812,
    longitude: -78.9985,
    photo_base64: null,
    confirmations_count: 2,
    minutes_ago: 18
  },
  {
    client_uuid: 'seed-inc-002',
    type: 'INUNDACION',
    severity: 'CRITICA',
    status: 'CONFIRMADO',
    zone: 'Víctor Larco - Buenos Aires Sur (Av. Larco cdra. 14)',
    description:
      'Aniego severo supera los 45 cm de altura e impide el tránsito vehicular y peatonal. Se requiere motobomba urgente.',
    latitude: -8.1365,
    longitude: -79.0512,
    photo_base64: null,
    confirmations_count: 5,
    minutes_ago: 42
  },
  {
    client_uuid: 'seed-inc-003',
    type: 'VIA_BLOQUEADA',
    severity: 'MEDIA',
    status: 'CONFIRMADO',
    zone: 'Moche - Puente Moche (Panamericana Norte)',
    description:
      'Acumulación de sedimentos y caída de poste eléctrico restringen el paso en un carril sentido sur a norte.',
    latitude: -8.1632,
    longitude: -79.0108,
    photo_base64: null,
    confirmations_count: 3,
    minutes_ago: 65
  },
  {
    client_uuid: 'seed-inc-004',
    type: 'RIESGO_DESBORDE',
    severity: 'CRITICA',
    status: 'REPORTADO',
    zone: 'Laredo - Ribera del Río Moche (Sector Quirihuac)',
    description:
      'Caudal del río aumentó rápidamente tras lluvias en la sierra; el agua está a menos de 40 cm del borde de la defensa ribereña.',
    latitude: -8.0845,
    longitude: -78.939,
    photo_base64: null,
    confirmations_count: 1,
    minutes_ago: 28
  },
  {
    client_uuid: 'seed-inc-005',
    type: 'INUNDACION',
    severity: 'MEDIA',
    status: 'REPORTADO',
    zone: 'La Esperanza - Parte Alta (Av. Indoamérica)',
    description:
      'Escorrentía fuerte desde las partes altas ha colapsado los buzones de desagüe en tres cuadras.',
    latitude: -8.0715,
    longitude: -79.0435,
    photo_base64: null,
    confirmations_count: 0,
    minutes_ago: 12
  },
  {
    client_uuid: 'seed-inc-006',
    type: 'VIA_BLOQUEADA',
    severity: 'BAJA',
    status: 'ATENDIDO',
    zone: 'Huanchaco - Curva del Sun (Vía Costanera)',
    description:
      'Lodo y ramas sobre la calzada fueron despejados por cuadrilla municipal; tránsito restablecido con precaución.',
    latitude: -8.0942,
    longitude: -79.1064,
    photo_base64: null,
    confirmations_count: 4,
    minutes_ago: 140
  },
  {
    client_uuid: 'seed-inc-007',
    type: 'HUAICO',
    severity: 'MEDIA',
    status: 'CONFIRMADO',
    zone: 'Florencia de Mora - Calle 20 de Junio',
    description:
      'Deslizamiento menor de tierra húmeda cubre la vereda y bloquea el acceso de ambulancias hacia la posta local.',
    latitude: -8.0858,
    longitude: -79.0215,
    photo_base64: null,
    confirmations_count: 3,
    minutes_ago: 55
  }
];

const SEED_HELP_POSTS = [
  {
    post_type: 'DEMANDA',
    category: 'AGUA',
    title: 'Agua potable urgente para 15 familias aisladas',
    description:
      'Corte total de agua desde ayer por rotura de tubería matriz tras el paso del huaico. Hay niños y adultos mayores.',
    zone: 'Alto Trujillo - Barrio 3 (Mz. K)',
    contact_name: 'Rosa Mendoza',
    contact_phone: '949123456',
    status: 'ABIERTO',
    minutes_ago: 25
  },
  {
    post_type: 'DEMANDA',
    category: 'EVACUACION',
    title: 'Evacuación para adulto mayor en silla de ruedas',
    description:
      'El agua está entrando al primer piso y necesitamos ayuda con vehículo alto para trasladarlo a casa de familiares en Centro.',
    zone: 'El Porvenir - Av. Sánchez Carrión cdra. 8',
    contact_name: 'Luis Quispe',
    contact_phone: '948221334',
    status: 'ABIERTO',
    minutes_ago: 15
  },
  {
    post_type: 'DEMANDA',
    category: 'VIVERES',
    title: 'Víveres no perecibles y leche para albergue temporal',
    description:
      'Estamos alojando a 22 vecinos evacuados en la losa deportiva. Se necesita arroz, conservas, agua y pañales.',
    zone: 'Víctor Larco - Coliseo Municipal',
    contact_name: 'María Elena Chávez',
    contact_phone: '947556789',
    status: 'EN_COORDINACION',
    minutes_ago: 50
  },
  {
    post_type: 'DEMANDA',
    category: 'ABRIGO',
    title: 'Frazadas, colchonetas y plásticos para techos',
    description:
      'Lluvia intensa filtró techos de calamina en 6 viviendas precarias. Necesitamos rollos de plástico grueso y frazadas.',
    zone: 'La Esperanza - Sector Jerusalén',
    contact_name: 'Jorge Valverde',
    contact_phone: '944332211',
    status: 'ABIERTO',
    minutes_ago: 35
  },
  {
    post_type: 'OFERTA',
    category: 'TRANSPORTE',
    title: 'Camioneta 4x4 disponible para evacuación o carga',
    description:
      'Disponible hasta las 11:00 p. m. para trasladar personas vulnerables o llevar agua/víveres a zonas con barro.',
    zone: 'Trujillo Centro - Óvalo Papal',
    contact_name: 'Carlos Paredes',
    contact_phone: '948654321',
    status: 'ABIERTO',
    minutes_ago: 20
  },
  {
    post_type: 'OFERTA',
    category: 'ACOPIO',
    title: 'Punto de acopio vecinal y estación de carga eléctrica',
    description:
      'Contamos con generador eléctrico para cargar celulares y recepción de donaciones de agua, ropa seca y botas.',
    zone: 'Urb. Primavera - Parroquia San Esteban',
    contact_name: 'Ana Sofía Rojas',
    contact_phone: '949876543',
    status: 'ABIERTO',
    minutes_ago: 70
  },
  {
    post_type: 'OFERTA',
    category: 'VOLUNTARIOS',
    title: 'Brigada de 6 voluntarios con palas, picos y botas',
    description:
      'Equipo juvenil organizado listo para apoyar en llenado de sacos terreros o limpieza de accesos bloqueados.',
    zone: 'Florencia de Mora - Plaza de Armas',
    contact_name: 'Diego Morales',
    contact_phone: '946112233',
    status: 'EN_COORDINACION',
    minutes_ago: 45
  },
  {
    post_type: 'OFERTA',
    category: 'INSUMOS',
    title: '200 sacos terreros y botiquín de primeros auxilios',
    description:
      'Entregados a la junta vecinal de la zona baja para contención de agua en las esquinas críticas.',
    zone: 'Moche Pueblo - Plaza Principal',
    contact_name: 'Elena Torres',
    contact_phone: '945998877',
    status: 'ATENDIDO',
    minutes_ago: 120
  }
];

function formatSqliteTimestamp(minutesAgo) {
  const date = new Date(Date.now() - minutesAgo * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function seedDatabase({ force = false } = {}) {
  const db = getDb();

  const { count: incidentCount } = db.prepare('SELECT COUNT(*) AS count FROM incidents').get();
  const { count: helpCount } = db.prepare('SELECT COUNT(*) AS count FROM help_posts').get();

  if (!force && incidentCount > 0 && helpCount > 0) {
    return { seeded: false, incidentCount, helpCount };
  }

  db.exec('BEGIN');
  try {
    if (force) {
      db.exec('DELETE FROM incident_confirmations;');
      db.exec('DELETE FROM incidents;');
      db.exec('DELETE FROM help_posts;');
      db.exec("DELETE FROM sqlite_sequence WHERE name IN ('incidents', 'incident_confirmations', 'help_posts');");
    }

    if (force || incidentCount === 0) {
      const insertIncident = db.prepare(`
        INSERT INTO incidents (
          client_uuid, type, severity, status, zone, description,
          latitude, longitude, photo_base64, confirmations_count, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const insertConfirmation = db.prepare(`
        INSERT INTO incident_confirmations (incident_id, device_id, created_at)
        VALUES (?, ?, ?)
      `);

      for (const item of SEED_INCIDENTS) {
        const ts = formatSqliteTimestamp(item.minutes_ago);
        const result = insertIncident.run(
          item.client_uuid,
          item.type,
          item.severity,
          item.status,
          item.zone,
          item.description,
          item.latitude,
          item.longitude,
          item.photo_base64,
          item.confirmations_count,
          ts,
          ts
        );

        const incidentId = Number(result.lastInsertRowid);
        for (let i = 1; i <= item.confirmations_count; i++) {
          insertConfirmation.run(incidentId, `seed-neighbor-${i}`, ts);
        }
      }
    }

    if (force || helpCount === 0) {
      const insertHelpPost = db.prepare(`
        INSERT INTO help_posts (
          post_type, category, title, description, zone,
          contact_name, contact_phone, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const post of SEED_HELP_POSTS) {
        const ts = formatSqliteTimestamp(post.minutes_ago);
        insertHelpPost.run(
          post.post_type,
          post.category,
          post.title,
          post.description,
          post.zone,
          post.contact_name,
          post.contact_phone,
          post.status,
          ts,
          ts
        );
      }
    }

    db.exec('COMMIT');
    return {
      seeded: true,
      incidentCount: SEED_INCIDENTS.length,
      helpCount: SEED_HELP_POSTS.length
    };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
