import { EstadoAplicacion } from './core/EstadoAplicacion.js';
import { GestorVistas } from './core/GestorVistas.js';
import { cargarSemillas } from './servicios/DatosService.js';
import { imagenes } from './servicios/ImagenesService.js';
import { VistaInicio } from './vistas/VistaInicio.js';
import { VistaCatalogo } from './vistas/VistaCatalogo.js';
import { VistaFicha } from './vistas/VistaFicha.js';
import { VistaAtelier } from './vistas/VistaAtelier.js';
import { VistaEditorial } from './vistas/VistaEditorial.js';
import { VistaPieza } from './vistas/VistaPieza.js';
import { VistaPendiente } from './vistas/VistaPendiente.js';
import { VistaSalon } from './vistas/VistaSalon.js';
import { VistaMiMaison } from './vistas/VistaMiMaison.js';
import { VistaBackstage } from './vistas/VistaBackstage.js';
import { Almacen } from './servicios/Almacen.js';
import { GestorDatos } from './servicios/GestorDatos.js';
import { ApisService } from './servicios/ApisService.js';
import { el } from './util/dom.js';

const principal = document.getElementById('principal');
const zonaEstado = document.getElementById('estado');
let temporizador;

function avisar(mensaje) {
  zonaEstado.textContent = mensaje;
  zonaEstado.classList.add('visible');
  clearTimeout(temporizador);
  temporizador = setTimeout(() => zonaEstado.classList.remove('visible'), 2600);
}

function prepararMenu() {
  const boton = document.getElementById('menuBoton');
  const nav = document.getElementById('navPrincipal');
  boton.addEventListener('click', () => {
    const abierto = nav.classList.toggle('abierto');
    boton.setAttribute('aria-expanded', String(abierto));
  });
  nav.addEventListener('click', (e) => {
    if (e.target.closest('a')) { nav.classList.remove('abierto'); boton.setAttribute('aria-expanded', 'false'); }
  });
}

async function iniciar() {
  prepararMenu();
  principal.replaceChildren(el('p', { class: 'cargando', text: 'Abriendo el taller…' }));

  const estado = new EstadoAplicacion();
  const almacen = new Almacen();
  let datos;
  let arranque;
  try {
    const [semillas] = await Promise.all([cargarSemillas(), imagenes.cargar()]);
    datos = new GestorDatos({ semillas, almacen });
    arranque = datos.iniciar();
  } catch (error) {
    principal.replaceChildren(el('div', { class: 'contenedor pendiente' },
      el('h1', { text: 'No se pudo abrir el catálogo' }),
      el('p', { text: error.message }),
      el('button', { class: 'boton', attrs: { type: 'button' }, text: 'Reintentar', on: { click: () => iniciar() } })));
    return;
  }

  const { casa, atencion } = datos;
  estado.conectar(datos);
  if (arranque.aviso) setTimeout(() => avisar(arranque.aviso), 400);

  const contadorFav = document.getElementById('contadorFavoritos');
  const pintarContador = () => { contadorFav.textContent = String(estado.totalFavoritos); };
  pintarContador();
  estado.alCambiarFavoritos(pintarContador);

  const contexto = {
    casa, atencion, datos, almacen, estado, avisar,
    apis: new ApisService(almacen),
    avisarFavorito: (prenda, guardado, error) => avisar(error ?? (guardado ? `${prenda.nombre} se guardó en favoritos` : `${prenda.nombre} se quitó de favoritos`)),
  };

  const rutas = [
    { patron: /^\/$/, nombre: 'inicio', crear: (_, __, ctx) => new VistaInicio(ctx) },
    { patron: /^\/catalogo$/, nombre: 'catalogo', crear: (_, q, ctx) => new VistaCatalogo(q, ctx) },
    { patron: /^\/prenda\/([A-Z]{2}-\d{3})$/, nombre: 'catalogo', crear: ([id], _, ctx) => new VistaFicha(id, ctx) },
    { patron: /^\/atelier$/, nombre: 'atelier', crear: (_, q, ctx) => new VistaAtelier(q, ctx) },
    { patron: /^\/editorial$/, nombre: 'editorial', crear: (_, q, ctx) => new VistaEditorial(q, ctx) },
    { patron: /^\/editorial\/([A-Z]{3}-\d{2})$/, nombre: 'editorial', crear: ([id], _, ctx) => new VistaPieza(id, ctx) },
    { patron: /^\/salon$/, nombre: 'salon', crear: (_, q, ctx) => new VistaSalon(q, ctx) },
    { patron: /^\/mi-maison$/, nombre: 'mi-maison', crear: (_, q, ctx) => new VistaMiMaison(q, ctx) },
    { patron: /^\/backstage$/, nombre: 'backstage', crear: (_, q, ctx) => new VistaBackstage(q, ctx) },
    { patron: /.*/, nombre: '', crear: (_, q, ctx) => new VistaPendiente() },
  ];

  new GestorVistas(principal, rutas, contexto).iniciar();

  window.addEventListener('scroll', () => {
    document.getElementById('cabecera').classList.toggle('con-borde', window.scrollY > 20);
  }, { passive: true });
}

iniciar();
