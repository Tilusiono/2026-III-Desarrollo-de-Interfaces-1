function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

function id(value) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number <= 0) fail(400, 'ID inválido');
  return number;
}
module.exports = {
  fail,
  id
};