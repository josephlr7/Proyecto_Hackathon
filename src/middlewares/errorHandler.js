export class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
  });
}

export function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  const payload = {
    error: err.message || 'Error interno del servidor'
  };
  if (err.details) {
    payload.details = err.details;
  }
  if (status >= 500) {
    console.error('[API Error]', err);
  }
  res.status(status).json(payload);
}
