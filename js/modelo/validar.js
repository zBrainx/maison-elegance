export function texto(valor, campo, max = 100) {
  if (typeof valor !== 'string' || !valor.trim()) throw new Error(`${campo} es obligatorio`);
  if (valor.trim().length > max) throw new Error(`${campo} admite máximo ${max} caracteres`);
  return valor.trim();
}

export function textoOpcional(valor, campo, max = 100) {
  if (valor === undefined || valor === null || valor === '') return '';
  return texto(String(valor), campo, max);
}

export function correo(valor) {
  const c = texto(valor, 'El correo', 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(c)) throw new Error(`Correo inválido: ${valor}`);
  return c;
}

export function identificador(valor, prefijo) {
  if (!new RegExp(`^${prefijo}-\\d{3}$`).test(valor ?? '')) throw new Error(`Identificador inválido: ${valor} (se espera ${prefijo}-000)`);
  return valor;
}

export function fechaISO(valor, campo = 'La fecha') {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor ?? '');
  if (!m) throw new Error(`${campo} no es válida`);
  const f = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (f.getMonth() !== Number(m[2]) - 1) throw new Error(`${campo} no existe`);
  return valor;
}

export function aFecha(iso) {
  const [a, m, d] = fechaISO(iso).split('-').map(Number);
  return new Date(a, m - 1, d);
}

export function aISO(fecha) {
  const p = (n) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${p(fecha.getMonth() + 1)}-${p(fecha.getDate())}`;
}

export function aMarca(fecha) {
  const p = (n) => String(n).padStart(2, '0');
  return `${aISO(fecha)}T${p(fecha.getHours())}:${p(fecha.getMinutes())}`;
}

export function siguienteId(prefijo, existentes) {
  const max = [...existentes]
    .map((id) => Number(/-(\d{3})$/.exec(id)?.[1] ?? 0))
    .reduce((a, b) => Math.max(a, b), 0);
  if (max >= 999) throw new Error(`Ya no hay identificadores libres para ${prefijo}`);
  return `${prefijo}-${String(max + 1).padStart(3, '0')}`;
}
