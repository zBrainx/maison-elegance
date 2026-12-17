import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pedirJSON, validarTasas, validarFestivos, festivosLocales, ApisService, convertir } from '../js/servicios/ApisService.js';
import { Almacen, CLAVES } from '../js/servicios/Almacen.js';
import { memoria } from './ayuda.mjs';

const TASAS = { amount: 1, base: 'MXN', date: '2026-12-15', rates: { EUR: 0.0472, USD: 0.0551 } };
const resp = (cuerpo, status = 200) => ({ ok: status < 400, status, json: async () => cuerpo });
function falso(...respuestas) {
  const f = async () => {
    f.llamadas += 1;
    const r = respuestas[Math.min(f.llamadas - 1, respuestas.length - 1)];
    if (r instanceof Error) throw r;
    return r;
  };
  f.llamadas = 0;
  return f;
}
const sinRed = () => new TypeError('Failed to fetch');
const rapido = { espera: 1 };

test('Éxito: valida y regresa los datos normalizados', async () => {
  const r = await pedirJSON('x', { validar: validarTasas, fetchFn: falso(resp(TASAS)), ...rapido });
  assert.deepEqual(r, { fecha: '2026-12-15', tasas: { USD: 0.0551, EUR: 0.0472 } });
});

test('HTTP 500: reintenta una vez y luego informa el error', async () => {
  const f = falso(resp({}, 500));
  await assert.rejects(pedirJSON('x', { validar: validarTasas, fetchFn: f, ...rapido }), /HTTP 500/);
  assert.equal(f.llamadas, 2);
});

test('HTTP 500 y luego éxito: el reintento recupera', async () => {
  const f = falso(resp({}, 503), resp(TASAS));
  const r = await pedirJSON('x', { validar: validarTasas, fetchFn: f, ...rapido });
  assert.equal(r.tasas.USD, 0.0551);
  assert.equal(f.llamadas, 2);
});

test('HTTP 404: no se reintenta', async () => {
  const f = falso(resp({}, 404));
  await assert.rejects(pedirJSON('x', { validar: validarTasas, fetchFn: f, ...rapido }), /HTTP 404/);
  assert.equal(f.llamadas, 1);
});

test('Sin red: mensaje claro para la persona', async () => {
  await assert.rejects(pedirJSON('x', { validar: validarTasas, fetchFn: falso(sinRed()), ...rapido }), /Sin conexión/);
});

test('Timeout: se corta la espera', async () => {
  const lento = (url, { signal }) => new Promise((_, no) => signal.addEventListener('abort', () => no(signal.reason)));
  const vivo = setTimeout(() => {}, 5000);
  try {
    await assert.rejects(pedirJSON('x', { validar: validarTasas, fetchFn: lento, timeout: 20, reintentos: 0 }), /tardó demasiado/);
  } finally { clearTimeout(vivo); }
});

test('Forma inesperada o JSON inválido se rechaza', async () => {
  await assert.rejects(pedirJSON('x', { validar: validarTasas, fetchFn: falso(resp({ ...TASAS, base: 'USD' })), ...rapido }), /forma esperada/);
  await assert.rejects(pedirJSON('x', { validar: validarTasas, fetchFn: falso(resp({ ...TASAS, rates: { USD: -1, EUR: 1 } })), ...rapido }), /forma esperada/);
  const roto = { ok: true, status: 200, json: async () => { throw new SyntaxError('x'); } };
  await assert.rejects(pedirJSON('x', { validar: validarTasas, fetchFn: falso(roto), ...rapido }), /no es JSON válido/);
});

test('Tasas: éxito con fuente y se guardan en su propia caché', async () => {
  const st = memoria();
  const r = await new ApisService(new Almacen(st), falso(resp(TASAS))).tasas();
  assert.equal(r.estado, 'ok');
  assert.match(r.fuente.nombre, /Frankfurter/);
  assert.ok(st.mapa.has(CLAVES.cacheTasas));
  assert.ok(!st.mapa.has(CLAVES.estado));
});

test('Tasas: si falla, usa las guardadas y lo dice (respaldo identificado)', async () => {
  const al = new Almacen(memoria());
  await new ApisService(al, falso(resp(TASAS))).tasas();
  const r = await new ApisService(al, falso(sinRed())).tasas();
  assert.equal(r.estado, 'respaldo');
  assert.match(r.aviso, /últimas tasas guardadas \(del 2026-12-15\)/);
});

test('Tasas: si falla y no hay caché, no inventa tasas', async () => {
  await assert.rejects(new ApisService(new Almacen(memoria()), falso(sinRed())).tasas(), /No hay tasas guardadas/);
});

test('Tasas: una respuesta vieja se descarta (obsoleta)', async () => {
  let soltar;
  const primera = new Promise((ok) => { soltar = ok; });
  let n = 0;
  const f = async () => (++n === 1 ? primera : resp(TASAS));
  const api = new ApisService(new Almacen(memoria()), f);
  const p1 = api.tasas();
  const p2 = api.tasas();
  assert.equal((await p2).estado, 'ok');
  soltar(resp(TASAS));
  assert.equal((await p1).estado, 'obsoleta');
});

test('Conversión: redondeo a centavos', () => {
  assert.equal(convertir(33800, 0.0551), 1862.38);
  assert.equal(convertir(0, 0.05), 0);
});

const NAGER = [
  { date: '2027-09-16', localName: 'Día de la Independencia', name: 'Independence Day' },
  { date: '2027-01-01', localName: 'Año Nuevo', name: "New Year's Day" },
];

test('Festivos: éxito, ordenados y con el nombre en español', async () => {
  const r = await new ApisService(new Almacen(memoria()), falso(resp(NAGER))).festivos(2027);
  assert.equal(r.estado, 'ok');
  assert.deepEqual(r.festivos, [{ fecha: '2027-01-01', nombre: 'Año Nuevo' }, { fecha: '2027-09-16', nombre: 'Día de la Independencia' }]);
});

test('Festivos: lista vacía, de otro año o incompleta se rechaza', () => {
  assert.throws(() => validarFestivos([], 2027));
  assert.throws(() => validarFestivos([{ date: '2026-01-01', localName: 'x' }], 2027));
  assert.throws(() => validarFestivos([{ date: '2027-01-01' }], 2027));
});

test('Festivos: sin red usa la caché de ese año y, si no hay, el cálculo local', async () => {
  const al = new Almacen(memoria());
  await new ApisService(al, falso(resp(NAGER))).festivos(2027);
  const cache = await new ApisService(al, falso(sinRed())).festivos(2027);
  assert.equal(cache.estado, 'respaldo');
  assert.equal(cache.festivos.length, 2);
  const local = await new ApisService(al, falso(sinRed())).festivos(2028);
  assert.equal(local.estado, 'local');
  assert.match(local.aviso, /calculados localmente/);
});

test('Festivos locales: lunes móviles bien calculados (caso límite)', () => {
  assert.deepEqual(festivosLocales(2027).map((f) => f.fecha),
    ['2027-01-01', '2027-02-01', '2027-03-15', '2027-05-01', '2027-09-16', '2027-11-15', '2027-12-25']);
  assert.deepEqual(festivosLocales(2026).map((f) => f.fecha).slice(1, 3), ['2026-02-02', '2026-03-16']);
});

test('Países: normaliza, quita agregados regionales y traduce al español', async () => {
  const lista = Array.from({ length: 120 }, (_, i) => ({ iso2Code: `A${String.fromCharCode(65 + (i % 26))}`, name: `País ${i}`, region: { value: 'Europe' } }));
  lista.push({ iso2Code: 'MX', name: 'Mexico', region: { value: 'Latin America' } });
  lista.push({ iso2Code: 'ZJ', name: 'Latin America & Caribbean', region: { value: 'Aggregates' } });
  const r = await new ApisService(new Almacen(memoria()), falso(resp([{ page: 1 }, lista]))).paises();
  assert.equal(r.estado, 'ok');
  assert.ok(r.paises.some((p) => p.codigo === 'MX' && p.nombre === 'México'));
  assert.ok(!r.paises.some((p) => p.codigo === 'ZJ'));
});

test('Países: sin servicio ni caché se usa una lista local etiquetada', async () => {
  const r = await new ApisService(new Almacen(memoria()), falso(resp({}, 500))).paises();
  assert.equal(r.estado, 'local');
  assert.match(r.aviso, /lista local/);
});
