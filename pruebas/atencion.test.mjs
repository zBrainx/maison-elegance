import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Configuracion } from '../js/modelo/Configuracion.js';
import { Encargo, ETAPAS } from '../js/modelo/Encargo.js';
import { Almacen, CLAVES } from '../js/servicios/Almacen.js';
import { GestorDatos } from '../js/servicios/GestorDatos.js';
import { cargar, semillas, memoria, HOY } from './ayuda.mjs';

const cita = (o = {}) => ({
  clienteId: 'CLI-001', servicio: 'Asesoría de diseño', division: 'Gala',
  fecha: '2026-12-21', hora: '11:00', correo: 'valeria.ortega@ejemplo.mx', ...o,
});
const gestor = (storage = memoria()) => {
  const g = new GestorDatos({ semillas: semillas(), almacen: new Almacen(storage) });
  g.iniciar();
  return g;
};

test('Semillas: 3 perfiles, 3 citas y una cotización vinculada a un encargo', () => {
  const { atencion } = cargar();
  assert.equal(atencion.clientes().length, 3);
  assert.ok(atencion.citas().length >= 2);
  assert.equal(atencion.encargoDe('COT-001').id, 'ENC-001');
});

test('Separación de perfiles: cada uno ve solo sus citas, cotizaciones y encargos', () => {
  const { atencion } = cargar();
  assert.ok(atencion.citasDe('CLI-001').every((c) => c.clienteId === 'CLI-001'));
  assert.equal(atencion.cotizacionesDe('CLI-001').length, 0);
  assert.equal(atencion.cotizacionesDe('CLI-002').length, 1);
  assert.equal(atencion.encargosDe('CLI-003').length, 0);
});

test('Sin perfil guardado se elige el primero; un perfil inexistente se rechaza', () => {
  const { atencion } = cargar();
  assert.equal(atencion.clienteActivo.id, 'CLI-001');
  assert.throws(() => atencion.seleccionarPerfil('CLI-999'), /No existe/);
});

test('Favoritos sin duplicados: guardar dos veces alterna, no repite', () => {
  const { atencion } = cargar();
  const c = atencion.cliente('CLI-001');
  assert.equal(c.alternarFavorito('HC-001'), true);
  assert.equal(c.alternarFavorito('HC-001'), false);
  c.alternarFavorito('HC-001');
  assert.deepEqual(c.favoritos, ['HC-001']);
});

test('Correo único sin distinguir mayúsculas', () => {
  const { atencion } = cargar();
  assert.throws(() => atencion.guardarCliente({ nombre: 'Otra Persona', correo: 'VALERIA.ORTEGA@ejemplo.mx' }, { nuevo: true }), /ya es de/);
  assert.throws(() => atencion.guardarCliente({ nombre: 'Otra Persona', correo: 'sin-arroba' }, { nuevo: true }));
});

test('Cita válida: estado inicial pendiente con historial', () => {
  const { atencion } = cargar();
  const c = atencion.agendarCita(cita(), HOY);
  assert.equal(c.estado, 'pendiente');
  assert.equal(c.historial.length, 1);
});

test('Fecha pasada rechazada', () => {
  const { atencion } = cargar();
  assert.throws(() => atencion.agendarCita(cita({ fecha: '2026-12-01' }), HOY), /ya pasaron/);
});

test('Fuera de horario: domingo, antes de las 10 o a las 18 se rechaza', () => {
  const { atencion } = cargar();
  assert.throws(() => atencion.agendarCita(cita({ fecha: '2026-12-20' }), HOY), /Fuera del horario/);
  assert.throws(() => atencion.agendarCita(cita({ hora: '09:00' }), HOY), /Fuera del horario/);
  assert.throws(() => atencion.agendarCita(cita({ hora: '18:00' }), HOY), /Fuera del horario/);
});

test('Horario ocupado rechazado; cancelar libera el horario', () => {
  const { atencion } = cargar();
  const a = atencion.agendarCita(cita(), HOY);
  assert.throws(() => atencion.agendarCita(cita({ clienteId: 'CLI-002', correo: 'daniela.mendez@ejemplo.mx' }), HOY), /ocupado/);
  assert.ok(!atencion.bloquesLibres('2026-12-21', HOY).includes('11:00'));
  atencion.cancelarCita(a.id, HOY);
  assert.ok(atencion.bloquesLibres('2026-12-21', HOY).includes('11:00'));
  assert.ok(atencion.agendarCita(cita({ clienteId: 'CLI-002', correo: 'daniela.mendez@ejemplo.mx' }), HOY));
});

test('Día festivo: sin horarios libres y la cita se rechaza', () => {
  const { atencion } = cargar();
  atencion.fijarDiasCerrados([{ fecha: '2026-12-21', nombre: 'Día de prueba' }]);
  assert.deepEqual(atencion.bloquesLibres('2026-12-21', HOY), []);
  assert.throws(() => atencion.agendarCita(cita(), HOY), /cierra el 2026-12-21: Día de prueba/);
  assert.equal(atencion.bloquesLibres('2026-12-22', HOY).length, 8);
});

test('Cita con referencia a cotización de otro perfil o inexistente se rechaza', () => {
  const { atencion } = cargar();
  assert.throws(() => atencion.agendarCita(cita({ cotizacionId: 'COT-001' }), HOY), /otro perfil/);
  assert.throws(() => atencion.agendarCita(cita({ cotizacionId: 'COT-077' }), HOY), /no existe/);
  assert.throws(() => atencion.agendarCita(cita({ prendaId: 'ZZ-999' }), HOY), /no existe/);
});

test('Administración de estados: confirmar, no confirmar vencida, realizada solo si ya empezó', () => {
  const { atencion } = cargar();
  const c = atencion.agendarCita(cita(), HOY);
  assert.throws(() => atencion.marcarCitaRealizada(c.id, HOY), /confirmada/);
  atencion.confirmarCita(c.id, HOY);
  assert.throws(() => atencion.marcarCitaRealizada(c.id, HOY), /todavía no empieza/);
  atencion.marcarCitaRealizada(c.id, new Date('2026-12-21T12:00'));
  assert.deepEqual(atencion.cita(c.id).historial.map((h) => h.estado), ['pendiente', 'confirmada', 'realizada']);
  const d = atencion.agendarCita(cita({ hora: '15:00' }), HOY);
  assert.throws(() => atencion.confirmarCita(d.id, new Date('2026-12-22T10:00')), /venció/);
  assert.throws(() => atencion.cancelarCita(c.id, HOY), /ya está realizada/);
});

test('Guardar cotización exige perfil y queda a nombre del perfil activo', () => {
  const { atencion, casa } = cargar();
  atencion.seleccionarPerfil('CLI-003');
  const cot = atencion.guardarCotizacion(new Configuracion(casa.tarifario), HOY);
  assert.equal(cot.clienteId, 'CLI-003');
  assert.equal(cot.id, 'COT-002');
  assert.equal(cot.fecha, '2026-12-10');
});

test('Encargo: máximo uno por cotización', () => {
  const { atencion } = cargar();
  assert.throws(() => atencion.crearEncargo('COT-001', HOY), /ya tiene el encargo ENC-001/);
  assert.throws(() => atencion.crearEncargo('COT-404', HOY), /No existe/);
});

test('Encargo: avanza de una en una, progreso calculado y la entrega es terminal', () => {
  const e = new Encargo({ id: 'ENC-009', cotizacionId: 'COT-009', clienteId: 'CLI-001', fechaInicio: '2026-12-10' });
  assert.equal(e.progreso, 0);
  assert.equal(e.fechaEstimada, '2027-02-04');
  e.avanzar(HOY); e.avanzar(HOY);
  assert.equal(e.progreso, Math.round((2 / ETAPAS.length) * 100));
  while (!e.terminado) e.avanzar(HOY);
  assert.equal(e.progreso, 100);
  assert.equal(e.estado, 'entregado');
  assert.throws(() => e.avanzar(HOY), /ya se entregó/);
});

test('Encargo: un historial con saltos o retrocesos se rechaza al cargar', () => {
  assert.throws(() => new Encargo({ id: 'ENC-009', cotizacionId: 'COT-009', clienteId: 'CLI-001', fechaInicio: '2026-12-10',
    completadas: 2, historial: [{ etapa: ETAPAS[0], fecha: 'x' }, { etapa: ETAPAS[2], fecha: 'y' }] }), /no coincide/);
});

test('No se elimina una cotización con encargo; sí una sin referencias', () => {
  const { atencion, casa } = cargar();
  assert.throws(() => atencion.eliminarCotizacion('COT-001'), /encargo ENC-001/);
  atencion.seleccionarPerfil('CLI-001');
  const cot = atencion.guardarCotizacion(new Configuracion(casa.tarifario), HOY);
  atencion.eliminarCotizacion(cot.id);
  assert.equal(atencion.cotizacion(cot.id), null);
});

test('Indicadores calculados desde los registros', () => {
  const { atencion } = cargar();
  const i = atencion.indicadores(HOY);
  assert.equal(i.clientes, 3);
  assert.equal(i.citas, atencion.citas().length);
  assert.equal(i.montoCotizado, 33800);
  assert.equal(i.encargosEnCurso, 1);
  assert.equal(i.conversion, 100);
});

test('Código de prenda duplicado rechazado', () => {
  const { casa } = cargar();
  assert.throws(() => casa.guardarPrenda(casa.prenda('HC-001').toJSON(), { nueva: true }), /ya existe/);
});

test('Prenda en colección de otra división rechazada', () => {
  const { casa } = cargar();
  const d = { ...casa.prenda('HC-001').toJSON(), id: 'HC-099', coleccionId: 'COL-N1' };
  assert.throws(() => casa.guardarPrenda(d, { nueva: true }), /es de Novia/);
});

test('Precio inválido rechazado', () => {
  const { casa } = cargar();
  assert.throws(() => casa.guardarPrenda({ ...casa.prenda('HC-001').toJSON(), precioBase: -10 }));
});

test('Prenda referenciada no se borra (se desactiva); colección con prendas no se borra ni desactiva', () => {
  const { casa, atencion } = cargar();
  assert.throws(() => casa.eliminarPrenda('HC-001', atencion.referenciasDePrenda('HC-001')), /Desactívala/);
  assert.throws(() => casa.eliminarColeccion('COL-G1'), /tiene \d+ prendas/);
  const col = casa.coleccion('COL-G1').toJSON();
  assert.throws(() => casa.guardarColeccion({ ...col, activo: false }), /prendas activas/);
});

test('Cliente con historial no se borra; uno sin historial sí', () => {
  const { atencion } = cargar();
  assert.throws(() => atencion.eliminarCliente('CLI-002'), /tiene historial/);
  const n = atencion.guardarCliente({ nombre: 'Prueba Ficticia', correo: 'prueba@ejemplo.mx' }, { nuevo: true });
  atencion.eliminarCliente(n.id);
  assert.equal(atencion.cliente(n.id), null);
});

test('Transacción: si la operación falla no quedan cambios parciales', () => {
  const g = gestor();
  const antes = g.exportar();
  assert.throws(() => g.transaccion(() => {
    g.casa.prenda('HC-001').nombre = 'Cambiado a medias';
    g.casa.eliminarColeccion('COL-G1');
  }));
  assert.equal(g.casa.prenda('HC-001').nombre, 'Nox');
  assert.equal(g.exportar(), antes);
});

test('Recarga: lo guardado se recupera con constructores (favoritos, citas, cotizaciones)', () => {
  const storage = memoria();
  const g = gestor(storage);
  g.transaccion(() => {
    g.atencion.cliente('CLI-001').alternarFavorito('XV-003');
    g.atencion.agendarCita(cita(), HOY);
  });
  const g2 = gestor(storage);
  assert.ok(g2.atencion.cliente('CLI-001').esFavorito('XV-003'));
  assert.equal(g2.atencion.citas().length, 4);
  assert.equal(g2.estadoGuardado.origen, 'guardado');
});

test('No se repueblan listas vacías válidas', () => {
  const storage = memoria();
  const g = gestor(storage);
  const d = JSON.parse(g.exportar());
  d.citas = [];
  g.importar(JSON.stringify(d));
  assert.equal(gestor(storage).atencion.citas().length, 0);
});

test('JSON guardado corrupto: se cargan las semillas con aviso', () => {
  const storage = memoria();
  storage.setItem(CLAVES.estado, '{roto');
  const g = new GestorDatos({ semillas: semillas(), almacen: new Almacen(storage) });
  const r = g.iniciar();
  assert.equal(r.origen, 'semillas');
  assert.match(r.aviso, /no son JSON válido/);
});

test('Almacenamiento lleno: el error se informa y los cambios siguen en memoria', () => {
  const g = gestor(memoria({ falla: true }));
  g.transaccion(() => g.atencion.cliente('CLI-001').alternarFavorito('HC-002'));
  assert.equal(g.estadoGuardado.ok, false);
  assert.match(g.estadoGuardado.error, /almacenamiento lleno/);
  assert.ok(g.atencion.cliente('CLI-001').esFavorito('HC-002'));
});

test('Importar respaldo inválido no cambia el estado actual', () => {
  const g = gestor();
  const antes = g.exportar();
  assert.throws(() => g.importar('no es json'), /no es JSON válido/);
  assert.throws(() => g.importar('{"version":99}'), /versión 99/);
  const d = JSON.parse(antes);
  d.prendas[0].coleccionId = 'COL-ZZ';
  assert.throws(() => g.importar(JSON.stringify(d)));
  assert.equal(g.exportar(), antes);
});

test('Exportar, importar y restablecer', () => {
  const g = gestor();
  const copia = g.exportar();
  g.transaccion(() => g.atencion.agendarCita(cita(), HOY));
  g.importar(copia);
  assert.equal(g.atencion.citas().length, 3);
  g.transaccion(() => g.atencion.agendarCita(cita(), HOY));
  g.restablecer();
  assert.deepEqual(g.conteos(), { colecciones: 6, prendas: 28, tecnicas: 6, eventos: 4, articulos: 6, clientes: 3, citas: 3, cotizaciones: 1, encargos: 1 });
});
