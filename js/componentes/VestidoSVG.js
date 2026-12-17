






import { svg } from '../util/dom.js';

let contador = 0;


const SILUETAS = {
  princesa: {
    falda: 'M174,250 C150,330 70,520 40,640 Q200,690 360,640 C330,520 250,330 226,250 Z',
    l: 40, r: 360, y: 640, k: 0.55,
  },
  'linea-a': {
    falda: 'M174,250 C160,350 110,520 95,645 Q200,672 305,645 C290,520 240,350 226,250 Z',
    l: 95, r: 305, y: 645, k: 0.5,
  },
  sirena: {
    falda: 'M174,250 C168,330 178,430 182,470 C150,540 105,610 90,655 Q200,684 310,655 C295,610 250,540 218,470 C222,430 232,330 226,250 Z',
    l: 90, r: 310, y: 655, k: 0.15,
  },
  columna: {
    falda: 'M174,250 C172,350 160,520 150,640 Q200,656 250,640 C240,520 228,350 226,250 Z',
    l: 150, r: 250, y: 640, k: 0.8,
  },
};

const CORPINOS = {
  corazon: 'M160,152 Q180,136 200,154 Q220,136 240,152 L236,195 Q231,228 226,252 L174,252 Q169,228 164,195 Z',
  v: 'M152,124 L166,124 L200,190 L234,124 L248,124 L240,165 L236,195 Q231,228 226,252 L174,252 Q169,228 164,195 L160,165 Z',
  redondo: 'M150,128 Q175,118 188,118 Q200,132 212,118 Q225,118 250,128 L240,165 L236,195 Q231,228 226,252 L174,252 Q169,228 164,195 L160,165 Z',
};


export const CAPAS = {
  velo:       { nombre: 'Velo',        depth: -0.7, ex: -95, ey: -40 },
  capa:       { nombre: 'Capa',        depth: -0.45, ex: 95, ey: -20 },
  maniqui:    { nombre: 'Maniquí',     depth: 0,    ex: 0,   ey: 0 },
  base:       { nombre: 'Vestido',     depth: 0.2,  ex: 0,   ey: 40 },  
  falda:      { nombre: 'Falda',       depth: 0.2,  ex: 0,   ey: 70 },
  bordado:    { nombre: 'Bordado',     depth: 0.45, ex: 0,   ey: 125 },
  sobrefalda: { nombre: 'Sobrefalda',  depth: 0.65, ex: 0,   ey: 30 },
  corpino:    { nombre: 'Corpiño',     depth: 0.6,  ex: 0,   ey: -60 },
  cinturon:   { nombre: 'Talle',       depth: 0.75, ex: 0,   ey: -20 },
  cristales:  { nombre: 'Cristales',   depth: 1,    ex: 0,   ey: -125 },
  tiara:      { nombre: 'Tiara',       depth: 1.1,  ex: 0,   ey: -150 },
};


export function tono(hex, amt) {
  const n = parseInt(hex.replace('#', ''), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round((t - r) * p + r);
  g = Math.round((t - g) * p + g);
  b = Math.round((t - b) * p + b);
  return `rgb(${r},${g},${b})`;
}

function luminancia(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}


function aleatorio(semilla) {
  let s = semilla;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function capa(nombre, ...hijos) {
  const g = svg('g', { class: 'capa', 'data-capa': nombre }, ...hijos);
  return g;
}



export function crearVestido({ silueta = 'princesa', colorHex = '#d8a3ad', escote = 'corazon', material = '', capas = [], titulo = 'Ilustración de vestido', vista = 'frente' } = {}) {
  const id = `v${++contador}`;
  const s = SILUETAS[silueta] ?? SILUETAS.princesa;
  const tiene = (c) => capas.includes(c);
  const transparente = /organza|tul/i.test(material);
  const encaje = /encaje/i.test(material);
  const terciopelo = /terciopelo/i.test(material);
  const brillante = /sat[eé]n|seda/i.test(material); 

  
  const claro = luminancia(colorHex) > 0.75;
  const sombra = terciopelo ? -0.55 : claro ? -0.16 : -0.35;

  const viewBox = vista === 'detalle' ? '120 90 160 210' : '0 -40 400 760';

  
  const defs = svg('defs', {},
    svg('linearGradient', { id: `${id}-tela`, x1: '0', x2: '1', y1: '0', y2: '0' },
      svg('stop', { offset: '0', 'stop-color': tono(colorHex, sombra) }),
      svg('stop', { offset: '0.42', 'stop-color': tono(colorHex, terciopelo ? 0.08 : brillante ? 0.3 : 0.16) }),
      svg('stop', { offset: '0.58', 'stop-color': tono(colorHex, 0.05) }),
      svg('stop', { offset: '1', 'stop-color': tono(colorHex, sombra - 0.05) }),
    ),
    svg('linearGradient', { id: `${id}-caida`, x1: '0', x2: '0', y1: '0', y2: '1' },
      svg('stop', { offset: '0', 'stop-color': '#000', 'stop-opacity': '0' }),
      svg('stop', { offset: '1', 'stop-color': '#000', 'stop-opacity': claro ? '0.1' : '0.22' }),
    ),
    svg('linearGradient', { id: `${id}-velo`, x1: '0', x2: '0', y1: '0', y2: '1' },
      svg('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': '0.55' }),
      svg('stop', { offset: '1', 'stop-color': '#fff', 'stop-opacity': '0.18' }),
    ),
    svg('pattern', { id: `${id}-encaje`, width: '14', height: '14', patternUnits: 'userSpaceOnUse' },
      svg('circle', { cx: '7', cy: '7', r: '3.2', fill: 'none', stroke: '#fff', 'stroke-opacity': '0.35', 'stroke-width': '0.8' }),
      svg('circle', { cx: '0', cy: '0', r: '1.4', fill: '#fff', 'fill-opacity': '0.25' }),
      svg('circle', { cx: '14', cy: '14', r: '1.4', fill: '#fff', 'fill-opacity': '0.25' }),
    ),
  );

  const raiz = svg('g', { class: 'vestido__raiz' });

  
  if (tiene('velo')) {
    raiz.append(capa('velo',
      svg('path', { d: 'M192,58 C130,220 70,480 36,690 Q200,712 364,690 C330,480 270,220 208,58 Z', fill: `url(#${id}-velo)`, stroke: '#fff', 'stroke-opacity': '0.6', 'stroke-width': '1' }),
      svg('path', { d: 'M40,684 Q200,706 360,684', fill: 'none', stroke: '#fff', 'stroke-opacity': '0.8', 'stroke-width': '2', 'stroke-dasharray': '1 5', 'stroke-linecap': 'round' }),
    ));
  }

  
  if (tiene('capa')) {
    raiz.append(capa('capa',
      svg('path', { d: 'M146,122 C100,300 50,520 28,688 Q200,705 372,688 C350,520 300,300 254,122 Q200,108 146,122 Z', fill: tono(colorHex, -0.2), 'fill-opacity': '0.38', stroke: tono(colorHex, -0.35), 'stroke-opacity': '0.4' }),
    ));
  }

  
  raiz.append(capa('maniqui',
    svg('line', { x1: '200', y1: '600', x2: '200', y2: '700', stroke: '#8f877f', 'stroke-width': '4' }),
    svg('ellipse', { cx: '200', cy: '702', rx: '46', ry: '6', fill: '#8f877f' }),
    svg('rect', { x: '188', y: '62', width: '24', height: '58', rx: '4', fill: '#d9d3cb' }),
    svg('ellipse', { cx: '200', cy: '62', rx: '16', ry: '5', fill: '#c9c1b7' }),
    svg('circle', { cx: '200', cy: '52', r: '5', fill: '#8f877f' }),
    svg('path', { d: 'M188,112 Q150,116 142,138 Q150,160 160,170 L174,250 L226,250 L240,170 Q250,160 258,138 Q250,116 212,112 Z', fill: '#ddd7cf' }),
  ));

  
  const pliegues = [];
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7;
    const x0 = 180 + t * 40;
    const x1 = s.l + 18 + t * (s.r - s.l - 36);
    const cx = 200 + (x1 - 200) * s.k;
    pliegues.push(svg('path', {
      d: `M${x0.toFixed(1)},262 Q${cx.toFixed(1)},450 ${x1.toFixed(1)},${s.y + 8}`,
      fill: 'none', stroke: i % 2 ? '#fff' : '#000', 'stroke-opacity': i % 2 ? '0.18' : '0.12', 'stroke-width': '1.4',
    }));
  }
  raiz.append(capa('falda',
    svg('path', { d: s.falda, fill: `url(#${id}-tela)`, 'fill-opacity': transparente ? '0.9' : '1' }),
    svg('path', { d: s.falda, fill: `url(#${id}-caida)` }),
    encaje ? svg('path', { d: s.falda, fill: `url(#${id}-encaje)` }) : null,
    ...pliegues,
  ));

  
  if (tiene('bordado')) {
    const motivos = [];
    const n = Math.max(5, Math.round((s.r - s.l) / 38));
    for (let i = 0; i < n; i++) {
      const x = s.l + 22 + (i / (n - 1)) * (s.r - s.l - 44);
      const curva = 1 - Math.pow((x - 200) / ((s.r - s.l) / 2), 2);
      const y = s.y - 6 + curva * 14;
      motivos.push(flor(x, y, 6));
      if (i % 2 === 0) motivos.push(flor(x + 10, y - 30, 4));
    }
    raiz.append(capa('bordado', ...motivos));
  }

  
  if (tiene('sobrefalda')) {
    const izq = `M178,252 C150,330 ${s.l - 10},520 ${s.l - 25},${s.y + 8} Q${s.l + 60},${s.y + 30} 185,${s.y + 12} C190,500 194,350 196,256 Z`;
    raiz.append(capa('sobrefalda',
      svg('path', { d: izq, fill: tono(colorHex, 0.35), 'fill-opacity': '0.45', stroke: '#fff', 'stroke-opacity': '0.5' }),
      svg('path', { d: izq, fill: tono(colorHex, 0.35), 'fill-opacity': '0.45', stroke: '#fff', 'stroke-opacity': '0.5', transform: 'translate(400,0) scale(-1,1)' }),
    ));
  }

  
  const corpino = CORPINOS[escote] ?? CORPINOS.corazon;
  raiz.append(capa('corpino',
    svg('path', { d: corpino, fill: `url(#${id}-tela)` }),
    encaje ? svg('path', { d: corpino, fill: `url(#${id}-encaje)` }) : null,
    svg('path', { d: 'M184,160 Q181,210 185,252', fill: 'none', stroke: '#000', 'stroke-opacity': '0.18' }),
    svg('path', { d: 'M216,160 Q219,210 215,252', fill: 'none', stroke: '#000', 'stroke-opacity': '0.18' }),
  ));

  raiz.append(capa('cinturon',
    svg('rect', { x: '172', y: '246', width: '56', height: '8', rx: '2', fill: tono(colorHex, -0.25) }),
    svg('rect', { x: '172', y: '246', width: '56', height: '1.2', fill: '#fff', 'fill-opacity': '0.4' }),
  ));

  
  if (tiene('cristales')) {
    const azar = aleatorio(silueta.length * 31 + colorHex.length * 7 + 11);
    const puntos = [];
    for (let i = 0; i < 70; i++) {
      const y = 160 + azar() * 230;
      const ancho = y < 252 ? 34 : 26 + (y - 252) * 0.35 * (s.k + 0.4);
      const x = 200 + (azar() * 2 - 1) * ancho;
      puntos.push(svg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: (0.8 + azar() * 1.6).toFixed(2), fill: '#fff', 'fill-opacity': (0.5 + azar() * 0.5).toFixed(2) }));
    }
    raiz.append(capa('cristales', ...puntos));
  }

  if (tiene('tiara')) {
    raiz.append(capa('tiara',
      svg('path', { d: 'M182,58 L187,44 L193,53 L200,36 L207,53 L213,44 L218,58 Q200,62 182,58 Z', fill: '#cfd0d6', stroke: '#7d7f88', 'stroke-width': '0.8' }),
      svg('circle', { cx: '200', cy: '45', r: '2.4', fill: '#fff' }),
      svg('circle', { cx: '188', cy: '52', r: '1.4', fill: '#fff' }),
      svg('circle', { cx: '212', cy: '52', r: '1.4', fill: '#fff' }),
    ));
  }

  const raizSvg = svg('svg', {
    class: 'vestido', viewBox, role: 'img', 'aria-label': titulo,
    preserveAspectRatio: 'xMidYMid meet',
  }, defs, raiz);
  return raizSvg;
}

function flor(x, y, r) {
  const g = svg('g', { transform: `translate(${x.toFixed(1)},${y.toFixed(1)})` });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.append(svg('ellipse', {
      cx: (Math.cos(a) * r * 0.7).toFixed(2), cy: (Math.sin(a) * r * 0.7).toFixed(2),
      rx: (r * 0.55).toFixed(2), ry: (r * 0.3).toFixed(2),
      transform: `rotate(${(a * 180 / Math.PI).toFixed(0)} ${(Math.cos(a) * r * 0.7).toFixed(2)} ${(Math.sin(a) * r * 0.7).toFixed(2)})`,
      fill: 'none', stroke: '#eef0f4', 'stroke-width': '0.9',
    }));
  }
  g.append(svg('circle', { r: (r * 0.22).toFixed(2), fill: '#eef0f4' }));
  return g;
}
