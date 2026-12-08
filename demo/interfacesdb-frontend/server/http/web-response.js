// Las peticiones AJAX reciben JSON; los formularios sin JS conservan PRG.
export function responderOperacionWeb(req, res, result, ruta, mensajeOk, mensajeError) {
  const ok = result.status >= 200 && result.status < 300;
  const detalle = result.data?.message || result.data?.error;
  const message = ok ? mensajeOk : (typeof detalle === 'string' ? detalle : mensajeError);
  if (req.get?.('X-InterfacesDB-Async') === '1') {
    return res.status(ok ? 200 : 400).json({ ok, message });
  }
  return res.redirect(303, `${ruta}?${ok ? 'success' : 'error'}=${encodeURIComponent(message)}`);
}
