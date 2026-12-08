export function notFoundMiddleware(req, res) {
  const message = 'Ruta no encontrada';
  if (req.get('X-InterfacesDB-Async') === '1' || req.path.startsWith('/api/')) {
    return res.status(400).json({ ok: false, message });
  }
  return res.status(400).render('pages/error', { title: 'Error', active: '', message });
}

export function errorMiddleware(error, req, res, next) {
  if (res.headersSent) return next(error);
  const message = error.code === 'API_UNAVAILABLE' || error.code === 'API_TIMEOUT'
    ? 'No se pudo conectar con el backend' : 'No se pudo completar la operación';
  console.error(error.message);
  if (req.get('X-InterfacesDB-Async') === '1') {
    return res.status(400).json({ ok: false, message });
  }
  return res.status(400).render('pages/error', { title: 'Error', active: '', message });
}
