function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  let message = 'No se pudo completar la operación';
  if (error.name === 'ZodError') {
    const issue = error.issues[0];
    message = `Datos inválidos: ${issue.path.join('.')} ${issue.message}`;
  } else if (error.code === 'ER_DUP_ENTRY') {
    message = 'El registro ya existe';
  } else if (error.code === 'ER_ROW_IS_REFERENCED_2') {
    message = 'El registro tiene datos relacionados';
  } else if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    message = 'Referencia inexistente';
  } else if (error.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    message = 'Datos fuera del rango permitido';
  } else if (error.type === 'entity.parse.failed') {
    message = 'JSON inválido';
  } else if (error.status && error.status < 500) {
    message = error.message;
  } else {
    console.error(error);
  }
  return res.status(400).json({ error: message });
}
module.exports = errorHandler;
