function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.name === 'ZodError') return res.status(400).json({
    error: 'Datos inválidos',
    detalles: error.issues
  });
  if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({
    error: 'El registro ya existe'
  });
  if (error.code === 'ER_ROW_IS_REFERENCED_2') return res.status(409).json({
    error: 'El registro tiene datos relacionados'
  });
  if (error.code === 'ER_NO_REFERENCED_ROW_2') return res.status(400).json({
    error: 'Referencia inexistente'
  });
  if (error.code === 'ER_CHECK_CONSTRAINT_VIOLATED') return res.status(400).json({
    error: 'Restricción de datos inválida'
  });
  if (!error.status) console.error(error);
  res.status(error.status || 500).json({
    error: error.status ? error.message : 'Error interno del servidor'
  });
}
module.exports = errorHandler;