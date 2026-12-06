import express from 'express';
import cors from 'cors';
import { initDb } from './src/db/connection.js';
import { seedDatabase } from './src/db/seed.js';
import incidentsRouter from './src/routes/incidents.routes.js';
import helpPostsRouter from './src/routes/helpPosts.routes.js';
import { errorHandler, notFoundHandler } from './src/middlewares/errorHandler.js';

const PORT = Number(process.env.PORT) || 3001;

initDb();
const seedSummary = seedDatabase();

const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'alerta-norte-backend',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/incidents', incidentsRouter);
app.use('/api/help-posts', helpPostsRouter);

app.use('/api', notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`[AlertaNorte API] Servidor activo en http://localhost:${PORT}`);
  console.log('[AlertaNorte DB]', seedSummary);
});
