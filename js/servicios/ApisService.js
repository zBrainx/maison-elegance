import { CLAVES } from './Almacen.js';

export const FUENTE_TASAS = { nombre: 'Frankfurter (datos del Banco Central Europeo)', url: 'https://frankfurter.dev' };
export const FUENTE_PAISES = { nombre: 'Banco Mundial (API de países)', url: 'https://datahelpdesk.worldbank.org/knowledgebase/articles/898590' };
export const FUENTE_FESTIVOS = { nombre: 'Nager.Date (días festivos públicos)', url: 'https://date.nager.at' };
const urlFestivos = (anio) => `https://date.nager.at/api/v3/PublicHolidays/${anio}/MX`;
const URL_TASAS = 'https://api.frankfurter.dev/v1/latest?base=MXN&symbols=USD,EUR';
const URL_PAISES = 'https://api.worldbank.org/v2/country?format=json&per_page=400';

const PAISES_LOCALES = ['Argentina', 'Chile', 'Colombia', 'España', 'Estados Unidos', 'Guatemala', 'México', 'Perú']
  .map((nombre) => ({ nombre }));

class ErrorApi extends Error {}

export async function pedirJSON(url, { timeout = 6000, reintentos = 1, validar, fetchFn = fetch, espera = 600 }) {
  let ultimo;
  for (let intento = 0; intento <= reintentos; intento++) {
    try {
      const r = await fetchFn(url, { signal: AbortSignal.timeout(timeout) });
      if (!r.ok) {
        const err = new ErrorApi(`El servicio respondió con un error (HTTP ${r.status})`);
        if (r.status < 500) throw Object.assign(err, { definitivo: true });
        throw err;
      }
      let datos;
      try { datos = await r.json(); } catch { throw Object.assign(new ErrorApi('La respuesta no es JSON válido'), { definitivo: true }); }
      return validar(datos);
    } catch (e) {
      ultimo = e.name === 'TimeoutError' ? new ErrorApi('El servicio tardó demasiado en responder')
        : e instanceof ErrorApi ? e
          : e.name === 'TypeError' ? new ErrorApi('Sin conexión con el servicio') : new ErrorApi(e.message);
      if (e.definitivo || intento === reintentos) break;
      await new Promise((ok) => setTimeout(ok, espera * (intento + 1)));
    }
  }
  throw ultimo;
}

export function validarTasas(d) {
  const ok = d && d.base === 'MXN' && /^\d{4}-\d{2}-\d{2}$/.test(d.date ?? '')
    && ['USD', 'EUR'].every((m) => Number.isFinite(d.rates?.[m]) && d.rates[m] > 0);
  if (!ok) throw new ErrorApi('La respuesta del tipo de cambio no tiene la forma esperada');
  return { fecha: d.date, tasas: { USD: d.rates.USD, EUR: d.rates.EUR } };
}

export function validarPaises(d) {
  const lista = Array.isArray(d) ? d[1] : null;
  if (!Array.isArray(lista) || lista.length < 100) throw new ErrorApi('El catálogo de países no tiene la forma esperada');
  const es = new Intl.DisplayNames(['es'], { type: 'region' });
  const paises = lista
    .filter((p) => /^[A-Z]{2}$/.test(p?.iso2Code ?? '') && p.region?.value?.trim() !== 'Aggregates')
    .map((p) => {
      let nombre = p.name;
      try { nombre = es.of(p.iso2Code) ?? p.name; } catch {  }
      return { codigo: p.iso2Code, nombre };
    });
  if (paises.length < 100) throw new ErrorApi('El catálogo de países llegó incompleto');
  return paises.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

export function validarFestivos(d, anio) {
  if (!Array.isArray(d) || !d.length) throw new ErrorApi('La lista de días festivos no tiene la forma esperada');
  const festivos = d.map((f) => {
    const fecha = f?.date ?? '';
    const nombre = String(f?.localName ?? f?.name ?? '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !fecha.startsWith(`${anio}-`) || !nombre) {
      throw new ErrorApi('Un día festivo llegó incompleto');
    }
    return { fecha, nombre };
  });
  return festivos.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

export function festivosLocales(anio) {
  const p = (n) => String(n).padStart(2, '0');
  const lunes = (mes, n) => {
    const d = new Date(anio, mes - 1, 1);
    const primero = 1 + ((8 - d.getDay()) % 7);
    return `${anio}-${p(mes)}-${p(primero + (n - 1) * 7)}`;
  };
  return [
    { fecha: `${anio}-01-01`, nombre: 'Año Nuevo' },
    { fecha: lunes(2, 1), nombre: 'Día de la Constitución' },
    { fecha: lunes(3, 3), nombre: 'Natalicio de Benito Juárez' },
    { fecha: `${anio}-05-01`, nombre: 'Día del Trabajo' },
    { fecha: `${anio}-09-16`, nombre: 'Día de la Independencia' },
    { fecha: lunes(11, 3), nombre: 'Día de la Revolución' },
    { fecha: `${anio}-12-25`, nombre: 'Navidad' },
  ];
}

export class ApisService {
  #almacen;
  #fetch;
  #turnoTasas = 0;

  constructor(almacen, fetchFn = (...a) => fetch(...a)) {
    this.#almacen = almacen;
    this.#fetch = fetchFn;
  }

  async tasas() {
    const turno = ++this.#turnoTasas;
    try {
      const r = await pedirJSON(URL_TASAS, { validar: validarTasas, fetchFn: this.#fetch, timeout: 15000 });
      if (turno !== this.#turnoTasas) return { estado: 'obsoleta' };
      this.#almacen.escribirAuxiliar(CLAVES.cacheTasas, { ...r, consultado: new Date().toISOString() });
      return { estado: 'ok', ...r, fuente: FUENTE_TASAS };
    } catch (e) {
      if (turno !== this.#turnoTasas) return { estado: 'obsoleta' };
      const cache = this.#almacen.leerAuxiliar(CLAVES.cacheTasas);
      try {
        const r = validarTasas({ base: 'MXN', date: cache?.fecha, rates: cache?.tasas });
        return { estado: 'respaldo', ...r, fuente: FUENTE_TASAS, aviso: `${e.message}. Se muestran las últimas tasas guardadas (del ${r.fecha}).` };
      } catch {
        throw new ErrorApi(`${e.message}. No hay tasas guardadas: no se puede convertir por ahora.`);
      }
    }
  }

  async festivos(anio) {
    const cache = this.#almacen.leerAuxiliar(CLAVES.cacheFestivos) ?? {};
    try {
      const festivos = await pedirJSON(urlFestivos(anio), { validar: (d) => validarFestivos(d, anio), fetchFn: this.#fetch, timeout: 8000 });
      this.#almacen.escribirAuxiliar(CLAVES.cacheFestivos, { ...cache, [anio]: { festivos, consultado: new Date().toISOString() } });
      return { estado: 'ok', anio, festivos, fuente: FUENTE_FESTIVOS };
    } catch (e) {
      const guardado = cache[anio];
      if (Array.isArray(guardado?.festivos) && guardado.festivos.length) {
        return { estado: 'respaldo', anio, festivos: guardado.festivos, fuente: FUENTE_FESTIVOS,
          aviso: `${e.message}. Se usan los festivos de ${anio} guardados el ${guardado.consultado.slice(0, 10)}.` };
      }
      return { estado: 'local', anio, festivos: festivosLocales(anio), fuente: FUENTE_FESTIVOS,
        aviso: `${e.message}. Se usan los festivos oficiales calculados localmente.` };
    }
  }

  async paises() {
    try {
      const paises = await pedirJSON(URL_PAISES, { validar: validarPaises, fetchFn: this.#fetch, timeout: 8000 });
      this.#almacen.escribirAuxiliar(CLAVES.cachePaises, { paises, consultado: new Date().toISOString() });
      return { estado: 'ok', paises, fuente: FUENTE_PAISES };
    } catch (e) {
      const cache = this.#almacen.leerAuxiliar(CLAVES.cachePaises);
      if (Array.isArray(cache?.paises) && cache.paises.length) {
        return { estado: 'respaldo', paises: cache.paises, fuente: FUENTE_PAISES, aviso: `${e.message}. Se usa el catálogo guardado.` };
      }
      return { estado: 'local', paises: PAISES_LOCALES, aviso: `${e.message}. Se usa una lista local corta de países.` };
    }
  }
}

export function convertir(montoMxn, tasa) { return Math.round(montoMxn * tasa * 100) / 100; }
