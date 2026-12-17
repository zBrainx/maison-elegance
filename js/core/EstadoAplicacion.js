




export class EstadoAplicacion {
  #filtros = { texto: '', division: '', coleccion: '', color: '', silueta: '', material: '', orden: 'codigo' };
  #scrollCatalogo = 0;
  #tipoEditorial = 'todo'; 
  #datos = null;          
  #oyentes = new Set();

  
  conectar(datos) { this.#datos = datos; }

  get filtros() { return { ...this.#filtros }; }
  set filtros(f) { this.#filtros = { ...this.#filtros, ...f }; }
  limpiarFiltros() { this.#filtros = { texto: '', division: '', coleccion: '', color: '', silueta: '', material: '', orden: 'codigo' }; }

  get tipoEditorial() { return this.#tipoEditorial; }
  set tipoEditorial(t) {
    if (!['todo', 'tecnica', 'evento', 'articulo'].includes(t)) throw new Error(`Tipo de pieza inválido: ${t}`);
    this.#tipoEditorial = t;
  }

  get scrollCatalogo() { return this.#scrollCatalogo; }
  set scrollCatalogo(y) { this.#scrollCatalogo = y; }

  

  get #cliente() { return this.#datos?.atencion.clienteActivo ?? null; }

  esFavorito(id) { return this.#cliente?.esFavorito(id) ?? false; }
  get totalFavoritos() { return this.#cliente?.favoritos.length ?? 0; }

  
  alternarFavorito(id) {
    if (!this.#cliente) throw new Error('Elige un perfil en Mi Maison para guardar favoritos');
    const guardado = this.#datos.transaccion(() => this.#cliente.alternarFavorito(id));
    this.notificar();
    return guardado;
  }

  
  notificar() { this.#oyentes.forEach((fn) => fn()); }

  alCambiarFavoritos(fn) { this.#oyentes.add(fn); return () => this.#oyentes.delete(fn); }
}
