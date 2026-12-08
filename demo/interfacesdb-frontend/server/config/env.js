import 'dotenv/config';

const apiUrl = process.env.API_BACKEND_URL || 'http://localhost:8082/api';

export const env = Object.freeze({
  PORT: Number(process.env.PORT || 8083),
  API_BACKEND_URL: apiUrl.replace(/\/$/, '')
});
