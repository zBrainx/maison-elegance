import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Configuracion } from '../js/modelo/Configuracion.js';
import { Cotizacion } from '../js/modelo/Cotizacion.js';
import { cargar } from './ayuda.mjs';

const { casa } = cargar();
const t = casa.tarifario;
const ejemplo = () => new Configuracion(t, {
  linea: 'XV', tejido: 'Tul bordado', extras: ['cristales', 'tiara'], confeccion: 'medida',
  medidas: { busto: 86, cintura: 68, cadera: 94 },
});

test('Ejemplo del PDF: XV + tul + cristales + tiara + a medida = $33,800', () => {
  assert.equal(ejemplo().total, 33800);
});

test('Quitar la tiara baja el total a $32,000', () => {
  const c = ejemplo();
  c.quitarExtra('tiara');
  assert.equal(c.total, 32000);
});

test('El total siempre es la suma del desglose', () => {
  const { renglones, total } = ejemplo().cotizar();
  assert.equal(renglones.reduce((s, r) => s + r.importe, 0), total);
  assert.deepEqual(renglones.map((r) => r.concepto), ['Base', 'Tejido', 'Complemento', 'Complemento', 'Confección']);
});

test('Cambiar de XV a Gala retira sobrefalda y tiara (incompatibles) y lo informa', () => {
  const c = new Configuracion(t, { linea: 'XV', extras: ['cristales', 'sobrefalda', 'tiara'] });
  const retirados = c.cambiarLinea('Gala');
  assert.deepEqual(retirados, ['sobrefalda', 'tiara']);
  assert.deepEqual(c.extras, ['cristales']);
});

test('Un complemento incompatible no se puede agregar (velo en XV)', () => {
  const c = new Configuracion(t, { linea: 'XV' });
  assert.throws(() => c.agregarExtra('velo'), /solo se ofrece para Novia/);
});

test('Un complemento no se duplica (Set)', () => {
  const c = new Configuracion(t, { linea: 'Gala' });
  c.agregarExtra('capa');
  c.agregarExtra('capa');
  assert.deepEqual(c.extras, ['capa']);
});

test('Valores fuera del tarifario se rechazan en los setters', () => {
  const c = new Configuracion(t);
  assert.throws(() => { c.tejido = 'Plástico'; });
  assert.throws(() => { c.color = 'fosforescente'; });
  assert.throws(() => c.cambiarLinea('Pijama'), /Línea no disponible/);
});

test('Medidas: negativas, cero o fuera de rango se rechazan', () => {
  const c = new Configuracion(t, { confeccion: 'medida' });
  assert.throws(() => c.fijarMedida('busto', -5), /positivo/);
  assert.throws(() => c.fijarMedida('busto', 0), /positivo/);
  assert.throws(() => c.fijarMedida('cintura', 200), /entre 45 y 150/);
  assert.throws(() => c.fijarMedida('cuello', 30), /desconocida/);
});

test('A medida sin medidas no se puede guardar', () => {
  const c = new Configuracion(t, { confeccion: 'medida' });
  assert.match(c.validarParaGuardar()[0], /faltan las medidas/);
  assert.throws(() => Cotizacion.desdeConfiguracion({ id: 'COT-090', clienteId: 'CLI-001', fecha: '2026-12-10' }, c));
});

test('Desde una prenda: su precio es la base y lo que trae incluido no se cobra otra vez', () => {
  const prenda = casa.todasLasPrendas().find((p) => p.capas.length && t.existeTejido(p.material));
  const { configuracion } = Configuracion.desdePrenda(t, prenda);
  const { renglones, total } = configuracion.cotizar();
  assert.equal(renglones[0].importe, prenda.precioBase);
  assert.equal(renglones[1].importe, 0);
  const confeccion = t.confeccion(configuracion.confeccion).precio;
  assert.equal(total, prenda.precioBase + confeccion);
});

test('Desde una prenda: un tejido nuevo cobra su suplemento completo; quitar algo incluido no descuenta', () => {
  const prenda = casa.todasLasPrendas().find((p) => p.capas.length && t.existeTejido(p.material));
  const { configuracion: c } = Configuracion.desdePrenda(t, prenda);
  const base = c.total;
  const otro = t.tejidos.find((x) => x.clave !== prenda.material);
  c.tejido = otro.clave;
  assert.equal(c.total, base + otro.precio);
  c.tejido = prenda.material;
  c.quitarExtra(c.extras[0]);
  assert.equal(c.total, base);
});

test('Tejido que el Atelier no trabaja (terciopelo) se sustituye y se avisa', () => {
  const prenda = casa.prenda('HC-001');
  const { configuracion, ajustes } = Configuracion.desdePrenda(t, prenda);
  assert.ok(t.existeTejido(configuracion.tejido));
  assert.match(ajustes[0], /no trabaja terciopelo/);
});

test('Cotización: copia independiente y congelada de la configuración', () => {
  const c = ejemplo();
  const cot = Cotizacion.desdeConfiguracion({ id: 'COT-090', clienteId: 'CLI-001', fecha: '2026-12-10' }, c);
  c.quitarExtra('tiara');
  assert.equal(cot.total, 33800);
  assert.ok(cot.configuracion.extras.includes('tiara'));
  const copia = cot.configuracion;
  copia.extras.push('velo');
  assert.ok(!cot.configuracion.extras.includes('velo'));
});

test('Cotización alterada a mano (total distinto al desglose) se rechaza', () => {
  const d = JSON.parse(JSON.stringify(Cotizacion.desdeConfiguracion({ id: 'COT-090', clienteId: 'CLI-001', fecha: '2026-12-10' }, ejemplo())));
  d.total = 1000;
  assert.throws(() => new Cotizacion(d), /no coincide con el desglose/);
});

test('Duplicar como borrador: la configuración guardada reconstruye el mismo total', () => {
  const cot = Cotizacion.desdeConfiguracion({ id: 'COT-090', clienteId: 'CLI-001', fecha: '2026-12-10' }, ejemplo());
  const borrador = new Configuracion(t, cot.configuracion);
  assert.equal(borrador.total, cot.total);
  borrador.quitarExtra('cristales');
  assert.equal(cot.total, 33800);
});

test('Conversión guardada: la clase calcula el monto y valida moneda, tasa y fecha', () => {
  const conv = { moneda: 'USD', tasa: 0.0551, fecha: '2026-12-15', fuente: 'Frankfurter', respaldo: false };
  const cot = Cotizacion.desdeConfiguracion({ id: 'COT-090', clienteId: 'CLI-001', fecha: '2026-12-16', conversion: conv }, ejemplo());
  assert.equal(cot.conversion.monto, 1862.38);
  assert.equal(new Cotizacion(JSON.parse(JSON.stringify(cot))).conversion.tasa, 0.0551);
  const d = JSON.parse(JSON.stringify(cot));
  assert.throws(() => new Cotizacion({ ...d, conversion: { ...conv, moneda: 'JPY' } }), /moneda/);
  assert.throws(() => new Cotizacion({ ...d, conversion: { ...conv, tasa: 0 } }), /positiva/);
  assert.equal(new Cotizacion({ ...d, conversion: undefined }).conversion, null);
});

test('Fotos: las rutas siguen la convención por vista y el video por código', () => {
  const p = casa.prenda('HC-001');
  assert.equal(p.fotoDe('frente'), 'recursos/prendas/HC-001.webp');
  assert.equal(p.fotoDe('espalda'), 'recursos/prendas/HC-001-espalda.webp');
  assert.equal(p.video, 'recursos/videos/HC-001.mp4');
  assert.equal(p.posterVideo, 'recursos/videos/HC-001.webp');
});
