export async function cargarSemillas(url = 'data/semillas.json') {
  let respuesta;
  try {
    respuesta = await fetch(url, { signal: AbortSignal.timeout(15000), cache: 'no-cache' });
  } catch (e) {
    const motivo = e.name === 'TimeoutError' ? 'se agotó el tiempo de espera' : 'no se pudo conectar';
    throw new Error(`No se cargaron los datos: ${motivo}. Abre el proyecto con un servidor local.`);
  }
  if (!respuesta.ok) throw new Error(`No se cargaron los datos (HTTP ${respuesta.status}).`);
  const datos = await respuesta.json();
  if (!Array.isArray(datos.prendas) || !Array.isArray(datos.colecciones)) {
    throw new Error('El archivo de datos no tiene la estructura esperada.');
  }
  return datos;
}
