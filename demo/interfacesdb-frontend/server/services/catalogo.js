// Obtiene catálogos paginados completos, sin limitar selectores a los primeros 100.
export async function listarCatalogo(service, query = {}) {
  const rows = [];
  for (let pagina = 1; ; pagina++) {
    const result = await service.listar({ ...query, pagina, limite: 100 });
    if (result.status < 200 || result.status >= 300 || !Array.isArray(result.data)) {
      throw Object.assign(new Error('No se pudo cargar el catálogo'), { status: result.status });
    }
    rows.push(...result.data);
    if (result.data.length < 100) return rows;
  }
}
