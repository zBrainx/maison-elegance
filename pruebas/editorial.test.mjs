import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PiezaEditorial, Tecnica, Evento, Articulo } from '../js/modelo/PiezaEditorial.js';
import { Revista } from '../js/modelo/Revista.js';
import { cargar, HOY } from './ayuda.mjs';

const { casa, datos } = cargar();
const revista = casa.revista;

test('Semillas: 6 técnicas, 4 eventos y 6 artículos', () => {
  assert.deepEqual(revista.conteo(), { todo: 16, tecnica: 6, evento: 4, articulo: 6 });
});

test('Herencia: cada pieza es una PiezaEditorial de su subclase', () => {
  assert.ok(revista.tecnicas().every((p) => p instanceof Tecnica && p instanceof PiezaEditorial));
  assert.ok(revista.articulos().every((p) => p instanceof Articulo));
  assert.ok(revista.todas().filter((p) => p.tipo === 'evento').every((p) => p instanceof Evento));
});

test('Polimorfismo: metadatos() y etiqueta cambian según la subclase', () => {
  const [tec] = revista.tecnicas();
  const [art] = revista.articulos();
  assert.equal(tec.etiqueta, 'Técnica');
  assert.notDeepEqual(tec.metadatos(), art.metadatos());
  assert.ok(revista.todas().every((p) => Array.isArray(p.metadatos()) && p.metadatos().length > 0));
});

test('La clase base es abstracta: no tiene tipo propio', () => {
  const base = Object.create(PiezaEditorial.prototype);
  assert.throws(() => base.tipo, /Subclase sin tipo/);
});

test('Eventos: 2 pasados y 2 próximos respecto a una fecha fija', () => {
  const { proximos, pasados } = revista.eventos(HOY);
  assert.equal(proximos.length, 2);
  assert.equal(pasados.length, 2);
  assert.ok(proximos[0].fechaOrden <= proximos[1].fechaOrden);
  assert.ok(pasados[0].fechaOrden >= pasados[1].fechaOrden);
});

test('Evento: el mismo día cuenta como próximo («Hoy») y el día anterior como pasado', () => {
  const e = revista.eventos(HOY).proximos[0];
  assert.equal(e.estado(e.fecha), 'proximo');
  assert.equal(e.cuando(e.fecha), 'Hoy');
  const despues = new Date(e.fecha); despues.setDate(despues.getDate() + 1);
  assert.equal(e.estado(despues), 'pasado');
});

test('Artículos ordenados del más reciente al más antiguo', () => {
  const a = revista.articulos();
  for (let i = 1; i < a.length; i++) assert.ok(a[i - 1].fechaOrden >= a[i].fechaOrden);
});

test('Vínculos al catálogo: las prendas citadas existen y se encuentran desde la prenda', () => {
  for (const p of revista.todas()) for (const id of p.prendas) assert.ok(casa.prenda(id), `${p.id} cita ${id}`);
  const citada = revista.todas().find((p) => p.prendas.length).prendas[0];
  assert.ok(revista.relacionadasCon(citada).length >= 1);
});

test('Código repetido en la editorial se rechaza', () => {
  const t = datos.editorial.tecnicas[0];
  assert.throws(() => new Revista({ tecnicas: [t, t] }), /Código repetido/);
});

test('Una pieza que cita una prenda inexistente no se guarda', () => {
  const d = { ...revista.tecnicas()[0].toJSON(), prendas: ['ZZ-999'] };
  assert.throws(() => casa.guardarPieza('tecnica', d), /no existe/);
});

test('Los getters entregan copias: cambiar la fecha devuelta no altera el evento', () => {
  const e = revista.eventos(HOY).proximos[0];
  const f = e.fecha;
  f.setFullYear(1990);
  assert.notEqual(e.fecha.getFullYear(), 1990);
});
