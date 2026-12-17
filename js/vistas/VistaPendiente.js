import { el } from '../util/dom.js';

export class VistaPendiente {
  titulo = 'Página no encontrada';

  render() {
    return el('div', { class: 'contenedor pendiente' },
      el('h1', { text: 'Esta página no existe' }),
      el('a', { class: 'boton', attrs: { href: '#/' }, text: 'Ir a La Maison' }));
  }
}
