import { test } from 'node:test';
import assert from 'node:assert/strict';
import { elegirProtagonistas } from '../js/componentes/HeroVestidos.js';
import { elegirDesfile } from '../js/componentes/DesfilePasarela.js';
import { PrendaGala, PrendaNovia, PrendaXV, Prenda } from '../js/modelo/Prenda.js';
import { cargar } from './ayuda.mjs';

const { casa } = cargar();

test('Semillas: 6 colecciones (2 por división) y 28 prendas activas (8/8/12)', () => {
  assert.equal(casa.colecciones().length, 6);
  for (const d of ['Gala', 'Novia', 'XV']) assert.equal(casa.resumenDivision(d).colecciones, 2);
  assert.equal(casa.prendasActivas().length, 28);
  assert.deepEqual(['Gala', 'Novia', 'XV'].map((d) => casa.resumenDivision(d).prendas), [8, 8, 12]);
});

test('Cada prenda pertenece a una colección de su misma división', () => {
  for (const p of casa.todasLasPrendas()) assert.equal(casa.coleccion(p.coleccionId).division, p.division);
});

test('Herencia: la fábrica crea la subclase según la división', () => {
  const tipo = { Gala: PrendaGala, Novia: PrendaNovia, XV: PrendaXV };
  for (const p of casa.todasLasPrendas()) {
    assert.ok(p instanceof tipo[p.division]);
    assert.ok(p instanceof Prenda);
  }
});

test('Polimorfismo: complementos compatibles distintos por división (velo solo Novia, tiara solo XV)', () => {
  const [g, n, x] = ['Gala', 'Novia', 'XV'].map((d) => casa.prendasActivas().find((p) => p.division === d));
  assert.ok(n.complementosCompatibles().includes('velo'));
  assert.ok(!g.complementosCompatibles().includes('velo'));
  assert.ok(x.complementosCompatibles().includes('tiara'));
  assert.ok(!n.complementosCompatibles().includes('tiara'));
});

test('Búsqueda por nombre sin acentos ni mayúsculas, y por código', () => {
  const p = casa.prenda('HC-001');
  assert.ok(casa.filtrar({ texto: p.nombre.toUpperCase() }).includes(p));
  assert.deepEqual(casa.filtrar({ texto: 'hc-001' }).map((x) => x.id), ['HC-001']);
});

test('Tres filtros combinados (AND) y estado vacío', () => {
  const p = casa.prenda('HC-001');
  const r = casa.filtrar({ division: p.division, color: p.color, silueta: p.silueta });
  assert.ok(r.length >= 1);
  assert.ok(r.every((x) => x.division === p.division && x.color === p.color && x.silueta === p.silueta));
  assert.deepEqual(casa.filtrar({ division: 'Novia', texto: 'no-existe-xyz' }), []);
});

test('Orden por precio (asc/desc) y por nombre', () => {
  const asc = casa.filtrar({ orden: 'precio-asc' }).map((p) => p.precioBase);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
  const desc = casa.filtrar({ orden: 'precio-desc' }).map((p) => p.precioBase);
  assert.deepEqual(desc, [...desc].sort((a, b) => b - a));
  const nom = casa.filtrar({ orden: 'nombre' }).map((p) => p.nombre);
  assert.deepEqual(nom, [...nom].sort((a, b) => a.localeCompare(b, 'es')));
});

test('Hero: una prenda por colección, prefiere la destacada con foto', () => {
  const elegidas = elegirProtagonistas(casa, () => true);
  assert.equal(elegidas.length, 6);
  assert.equal(new Set(elegidas.map((p) => p.coleccionId)).size, 6);
  for (const p of elegidas) {
    if (casa.prendasDe(p.coleccionId).some((x) => x.destacado)) assert.ok(p.destacado);
  }
});

test('Hero sin fotos: igual muestra una prenda por colección (respaldo SVG)', () => {
  assert.equal(elegirProtagonistas(casa, () => false).length, 6);
});

test('Desfile: solo prendas con video; las colecciones sin video se saltan', () => {
  const conVideo = new Set(['HC-001', 'BR-001']);
  const d = elegirDesfile(casa, (p) => conVideo.has(p.id));
  assert.deepEqual(d.map((p) => p.id).sort(), ['BR-001', 'HC-001']);
  assert.deepEqual(elegirDesfile(casa, () => false), []);
});

test('Una prenda desactivada desaparece del catálogo público y del hero', () => {
  const { casa: c } = cargar();
  const p = c.prenda('HC-001');
  p.desactivar();
  assert.ok(!c.prendasActivas().includes(p));
  assert.ok(!c.filtrar({ texto: 'HC-001' }).length);
  assert.ok(!elegirProtagonistas(c, () => true).includes(p));
  assert.ok(c.prenda('HC-001'));
});
