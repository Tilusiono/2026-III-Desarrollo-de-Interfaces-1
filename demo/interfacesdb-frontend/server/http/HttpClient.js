export class HttpClient {
  constructor(baseUrl, timeout = 10000) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.timeout = timeout;
  }

  async request(path, { method = 'GET', body, query = {} } = {}) {
    const url = new URL(`${this.baseUrl}${path}`);
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }

    let response;
    try {
      response = await fetch(url, {
        method,
        headers: {
          Accept: 'application/json',
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' })
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(this.timeout)
      });
    } catch (error) {
      error.code = error.name === 'TimeoutError' ? 'API_TIMEOUT' : 'API_UNAVAILABLE';
      throw error;
    }

    const raw = response.status === 204 ? '' : await response.text();
    let data = null;
    if (raw) {
      try { data = JSON.parse(raw); }
      catch { data = { message: raw }; }
    }
    return { status: response.status, data };
  }
}
