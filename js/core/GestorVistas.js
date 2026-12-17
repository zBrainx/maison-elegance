const RUTA_INICIAL = '#/';
const esRutaInterna = (href) => typeof href === 'string' && href.startsWith('#/');

export class GestorVistas {
  #contenedor;
  #rutas;
  #vistaActual = null;
  #rutaActual = null;
  #contexto;

  constructor(contenedor, rutas, contexto) {
    this.#contenedor = contenedor;
    this.#rutas = rutas;
    this.#contexto = contexto;
    document.addEventListener('click', (e) => this.#alHacerClic(e));
    window.addEventListener('popstate', (e) => this.#resolver(e.state?.ruta ?? RUTA_INICIAL));
    window.addEventListener('hashchange', () => {
      if (esRutaInterna(location.hash)) this.#irA(location.hash, { reemplazar: true });
    });
  }

  iniciar() {
    const ruta = esRutaInterna(location.hash) ? location.hash : (history.state?.ruta ?? RUTA_INICIAL);
    this.#irA(ruta, { reemplazar: true });
  }

  navegar(ruta) { this.#irA(ruta); }

  #irA(ruta, { reemplazar = false } = {}) {
    const limpia = location.pathname + location.search;
    if (reemplazar) history.replaceState({ ruta }, '', limpia);
    else if (ruta !== this.#rutaActual) history.pushState({ ruta }, '', limpia);
    else return;
    this.#resolver(ruta);
  }

  #alHacerClic(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href^="#"]');
    if (!a || a.target === '_blank') return;
    const href = a.getAttribute('href');
    e.preventDefault();
    if (esRutaInterna(href)) { this.#irA(href); return; }
    const destino = document.getElementById(href.slice(1));
    if (destino) { destino.focus({ preventScroll: true }); destino.scrollIntoView({ block: 'start' }); }
  }

  #resolver(rutaCompleta) {
    this.#rutaActual = rutaCompleta;
    const [ruta, cadena = ''] = (rutaCompleta.slice(1) || '/').split('?');
    const query = Object.fromEntries(new URLSearchParams(cadena));
    for (const r of this.#rutas) {
      const m = ruta.match(r.patron);
      if (m) return this.#mostrar(r, m.slice(1).map(decodeURIComponent), query);
    }
    return this.#mostrar(this.#rutas.at(-1), [], query);
  }

  #mostrar(ruta, params, query) {
    const cambiar = () => {
      this.#vistaActual?.unmount?.();
      const vista = ruta.crear(params, query, this.#contexto);
      this.#contenedor.replaceChildren(vista.render());
      this.#vistaActual = vista;
      this.#marcarNavegacion(ruta.nombre);
      document.title = `${vista.titulo ?? 'Maison Élégance'} — Maison Élégance`;
      vista.mount?.();
      if (!vista.conservaScroll) window.scrollTo({ top: 0, behavior: 'instant' });
      const h1 = this.#contenedor.querySelector('h1');
      if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    };
    if (document.startViewTransition && this.#vistaActual) {
      const t = document.startViewTransition(cambiar);
      const ignorar = () => {};
      t.ready.catch(ignorar);
      t.finished.catch(ignorar);
    } else cambiar();
  }

  #marcarNavegacion(nombre) {
    document.querySelectorAll('.nav a').forEach((a) => {
      if (a.dataset.ruta === nombre) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }
}
