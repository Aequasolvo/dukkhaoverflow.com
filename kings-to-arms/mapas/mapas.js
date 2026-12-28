// Mapas para 4 reyes: formas de cada mapa y cómo se dibujan.
// Todo se describe para el rey 0 (arriba a la izquierda) y se copia girado a los otros 3.
const C = 2880, W = 5760, TAU = Math.PI * 2;
const girar = (x, y, e) => e == 0 ? [x, y] : e == 1 ? [2 * C - y, x] : e == 2 ? [2 * C - x, 2 * C - y] : [y, 2 * C - x];
const REY = ['#3d7cf2', '#d93a2b', '#3fae3a', '#8a3fd1'];
const COLS = [580, 1290, 2000];
const casilla = c => c == 8 ? [1850, 1850] : [COLS[c % 3], COLS[c / 3 | 0]];
const DCAS = ['la esquina de afuera, lo más lejos del Demonio', 'contra el borde', 'contra el borde y pegada al vecino', 'contra el borde', 'al centro del cuadrante', 'pegada al vecino', 'contra el borde y pegada al otro vecino', 'pegada al otro vecino', 'pegada al Demonio'];

const AZAR = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const polar = (r, a) => [C + r * Math.cos(a), C + r * Math.sin(a)];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const NORTE = -Math.PI / 2, DIAG = -3 * Math.PI / 4;

// ---------------------------------------------------------------- mapas y formas
// El primer nombre de cada forma es el del juego (--forma=...).
const MAPAS = {
  valle: { nombre: "Valle de las Coronas", rey: 'del Rey Rufián', arbol: ['ar_valle'], suelo: '#4c8a37', mancha: '#5f9e44', orilla: '#cbb98a', agua: ['#2c6b9c', '#4d94bf'], formas: [
    ['cruz', 'Cruz', 'El río separa los 4 cuadrantes. Se pelea por los puentes, 2 o 3 con cada vecino.'],
    ['remolino', 'Remolino', 'Los 4 ríos giran hacia el mismo lado, así que con un vecino chocas antes que con el otro.'],
    ['lago', 'Lago central', 'El altar queda en una isla grande. Entre vecinos no hay agua: llegar al centro cuesta, atacarse no.'],
    ['fosos', 'Fosos', 'Cada base queda dentro de su propio río y el centro es campo abierto. Buena para defender.'],
    ['brazos', 'Dos brazos', 'Entre cada par de vecinos hay una franja neutral, con el dragón adentro.'],
    ['lagunas', 'Lagunas', 'Sin río ni puentes: se pasa por entre las lagunas y te pueden llegar por cualquier lado.']] },
  minas: { nombre: 'Minas del Barón', rey: 'del Rey Codicia', arbol: ['ar_minas', 'ar_minas2'], suelo: '#a5794a', mancha: '#b98c58', roca: 1, orilla: '#6d4d30', agua: ['#3d2a1c', '#5b4029'], jefe: 'm_minas', dragon: 'd_minas', formas: [
    ['canones', 'Cañones', 'Paredes de roca separan a los reyes y solo hay 3 pasos por lado, además del centro. Las 2 vagonetas de oro dan vueltas alrededor del altar.'],
    ['cavernas', 'Cavernas', 'Cada base está dentro de una caverna con 3 o 4 bocas. Se defiende bien, pero el oro queda afuera.'],
    ['pilares', 'Pilares', 'Grandes rocas sueltas. No hay paredes largas, pero sí muchos rincones para emboscar.'],
    ['boveda', 'Gran bóveda', 'Un muro redondo encierra el altar, con 8 entradas. Las vagonetas dan vueltas adentro.']] },
  pantano: { nombre: 'Pantano Sombrío', rey: 'del Duque Sombrío', noche: 1, arbol: ['ar_pantano', 'ar_pantano2'], suelo: '#55683a', mancha: '#64783f', orilla: '#77704a', agua: ['#1c3a35', '#2f5a4c'], jefe: 'm_pantano', dragon: 'd_pantano', formas: [
    ['islas', 'Archipiélago', 'Todo es agua menos las islas. Se avanza de isla en isla por pasarelas angostas.'],
    ['canales', 'Canales', 'Canales anchos y torcidos separan a los reyes. Los puentes son pocos y a oscuras.'],
    ['cienagas', 'Ciénagas', 'Muchos charcos grandes. Los faroles marcan los pasos seguros.'],
    ['isla', 'Isla del altar', 'Un pantano enorme rodea el altar y se entra por 8 calzadas.']] },
  hielo: { nombre: 'Lago Helado', rey: 'de la Reina Escarcha', arbol: ['ar_hielo'], suelo: '#dbe6ef', mancha: '#eaf1f7', hielo: 1, orilla: '#ffffff', agua: ['#8fc4e4', '#b9def2'], jefe: 'm_hielo', dragon: 'd_hielo', formas: [
    ['gran', 'Gran lago', 'Un solo lago congelado al centro, con el altar encima. Se cruza a pie y más rápido que por la nieve.'],
    ['cuatro', 'Cuatro lagos', 'Un lago congelado entre cada par de vecinos: el atajo para atacarse.'],
    ['congelado', 'Río congelado', 'Un río helado en cruz, sin puentes. Sirve de camino rápido hacia el altar.'],
    ['pista', 'Anillo de hielo', 'Una pista de hielo rodea el altar: el que la controla llega primero a todos lados.']] },
  volcan: { nombre: 'Volcán del Tirano', rey: 'del Gran Rey Tirano', arbol: ['ar_volcan'], suelo: '#51443f', mancha: '#5e4f48', orilla: '#2a1d1a', agua: ['#f0560f', '#ffb02e'], lava: 1, jefe: 'm_volcan', dragon: 'd_volcan', muralla: 1, formas: [
    ['anillo', 'Anillo de lava', 'La lava rodea el altar y solo se entra por 4 puentes, uno por rey.'],
    ['lava', 'Ríos de lava', 'Ríos de lava en cruz. A cada vecino se llega por 3 puentes o pasando por el altar.'],
    ['remolava', 'Remolino de lava', 'La lava baja girando desde el centro. Un vecino queda más a mano que el otro.'],
    ['crateres', 'Cráteres', 'Pozos de lava repartidos, sin puentes. Las murallas son la única defensa.']] },
};

// ---------------------------------------------------------------- distancias
const dBase = (b, p) => { let m = 1e9; for (let e = 0; e < 4; e++) { const q = girar(...p, e); m = Math.min(m, Math.hypot(Math.max(0, Math.abs(q[0] - b[0]) - 400), Math.max(0, Math.abs(q[1] - b[1]) - 400))); } return m; };
const seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, k = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - dx * k, p[1] - a[1] - dy * k); };
const dl = (p, l) => { let m = 1e9; for (let i = 0; i < Math.max(1, l.length - 1); i += 1) m = Math.min(m, seg(p, l[i], l[Math.min(i + 1, l.length - 1)])); return m; };
function agua(m, p) {   // negativo dentro del agua
  let d = m.todo ? -900 : 1e9, t = -1e9;
  for (let e = 0; e < 4; e++) {
    const q = girar(...p, e);
    for (const l of m.lagos) d = Math.min(d, Math.hypot(q[0] - l[0], q[1] - l[1]) - l[2]);
    for (const r of m.rios) d = Math.min(d, dl(q, r[0]) - r[1]);
    for (const r of m.tierras) t = Math.max(t, r[1] - dl(q, r[0]));
  }
  return Math.max(d, t);
}
const lejos = (m, p, r) => m.cosas.every(o => [0, 1, 2, 3].every(e => dist(girar(o[0], o[1], e), p) > r + (o[3] || 0)));
// Un mapa del juego (valle.json y otros.json) listo para dibujar.
const DET = { goblins: 'goblins', cementerio: 'cementerio', agua: 'agua', roca: 'roca', lava: 'lava', aire: 'aire', verdes: 'verdes' };
const TAM = { bosque: ['arbol', 210], pozo: ['pozo', 110], mina: ['mina', 210], farol: ['farol', 110], respiradero: ['respiradero', 150], lapidas: ['lapidas', 150] };
function delJuego(d, M) {
  const m = { b: d.b, rios: d.rios, lagos: d.lagos, tierras: d.tierras, puentes: [], pasarelas: [], cosas: [], solares: [...d.so, [d.b[0] + 300, d.b[1] + 160]], seg: d.seg, dr: d.dr, riel: d.ri, muros: d.mu, todo: d.f == 'islas', tormenta: M.hielo ? 1500 : 0 };
  for (const u of d.pu) if (u[5] == 2) { const x = Math.cos(u[2]) * (u[4] / 2 + 35), y = Math.sin(u[2]) * (u[4] / 2 + 35); m.pasarelas.push([[u[0] - x, u[1] - y], [u[0] + x, u[1] + y]]); } else m.puentes.push(u);
  m.cosas.push([...d.dr, M.dragon || 'dragon', 0, 330]);
  if (d.ta?.length) m.cosas.push([...d.ta, 'taller', 0, 230]);
  for (const r of d.er || []) m.cosas.push([r[0], r[1], r[2], 0, 230]);   // edificios especiales
  m.cerros = d.ce || [];
  for (const t of d.to) m.cosas.push([t[0], t[1], t[2], 0, t[2].startsWith('torre_m') && t[2] != 'torre_mago' ? 180 : 190]);
  for (const z of d.zo) m.cosas.push([z[0], z[1], z[2] == 'goblins' && M.jefe || DET[z[2]], 0, 230]);
  for (const o of d.ob) if (TAM[o[2]]) m.cosas.push([o[0], o[1], TAM[o[2]][0], 0, TAM[o[2]][1]]);
  return m;
}

// ---------------------------------------------------------------- dibujo
const HOJA = ['castillo', 'maravilla', 'torre_arqueros', 'torre_mago', 'torre_musgo', 'torre', 'pozo', 'vagoneta', 'mina', 'farol', 'respiradero', 'puerta', 'cristal', 'hongo', 'lapidas', 'rocas', 'ar_valle', '', 'ar_minas', 'ar_minas2', 'ar_pantano', 'ar_pantano2', 'ar_hielo', 'ar_volcan', 'demonio', 'dragon', 'goblins', 'cementerio', 'agua', 'roca', 'lava', 'aire', 'm_minas', 'm_pantano', 'm_hielo', 'm_volcan', 'carreta', '', '', 'cofre', 'verdes', 'd_minas', 'd_hielo', 'd_pantano', 'd_volcan', 'taller', 'forja', 'oso', 'santuario', 'ladrones'];
const hoja = new Image();
const CLARO = { goblins: '#8a7a3f', verdes: '#4f7d33', cementerio: '#77776f', lava: '#3a231a', roca: '#6d6a50', aire: '#79a067', agua: '#4f8f86', m_minas: '#7d5834', m_pantano: '#3d4a2a', m_hielo: '#b8c9d8', m_volcan: '#33261f' };
let tmp = null;

function dibuja(cv, id, m, o = {}) {
  const T = cv.width, k = T / W, M = MAPAS[id], g = cv.getContext('2d'), P = v => v * k, chico = T < 420;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = M.suelo; g.fillRect(0, 0, T, T);
  const r = AZAR(5);
  g.fillStyle = M.mancha; g.globalAlpha = .28;
  for (let i = 0; i < (chico ? 40 : 170); i++) { g.beginPath(); g.ellipse(r() * T, r() * T, P(60 + r() * 190), P(40 + r() * 120), r() * 3, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
  for (const c of m.cosas) if (CLARO[c[2]]) cuatro(c, (x, y) => { const q = g.createRadialGradient(P(x), P(y), 0, P(x), P(y), P(150)); q.addColorStop(0, CLARO[c[2]] + 'e0'); q.addColorStop(.7, CLARO[c[2]] + 'a0'); q.addColorStop(1, CLARO[c[2]] + '00'); g.fillStyle = q; g.fillRect(P(x - 150), P(y - 150), P(300), P(300)); });
  // cerros del Valle: 12 x 9 m, se suben por todos lados
  for (const c of m.cerros || []) for (let e = 0; e < 4; e++) { const [x, y] = girar(c[0], c[1], e); g.save(); g.translate(P(x), P(y)); g.rotate(c[2] + e * Math.PI / 2); g.scale(1, .76); for (const [r, col] of [[205, '#2f5f22aa'], [185, '#6aa548'], [130, '#83bb58'], [75, '#a0cf70']]) { g.fillStyle = col; g.beginPath(); g.arc(0, 0, P(r), 0, TAU); g.fill(); } g.restore(); }
  // agua, lava, hielo o roca: se pinta aparte con su orilla y se le quitan las islas
  tmp ??= document.createElement('canvas');
  const capa = (mas, col) => {
    tmp.width = tmp.height = T; const h = tmp.getContext('2d'); h.lineCap = h.lineJoin = 'round'; h.fillStyle = h.strokeStyle = col;
    if (m.todo) h.fillRect(0, 0, T, T);
    const pinta = (l, w) => { h.beginPath(); if (l.length < 2 || dist(l[0], l[l.length - 1]) < 1 && l.length == 2) { h.arc(P(l[0][0]), P(l[0][1]), Math.max(0, P(w)), 0, TAU); h.fill(); } else { l.forEach((q, i) => i ? h.lineTo(P(q[0]), P(q[1])) : h.moveTo(P(q[0]), P(q[1]))); h.lineWidth = Math.max(0, P(w * 2)); h.stroke(); } };
    for (let e = 0; e < 4; e++) { for (const l of m.lagos) pinta([girar(l[0], l[1], e)], l[2] + mas); for (const q of m.rios) pinta(q[0].map(p => girar(...p, e)), q[1] + mas); }
    h.globalCompositeOperation = 'destination-out';
    for (let e = 0; e < 4; e++) for (const q of m.tierras) pinta(q[0].map(p => girar(...p, e)), q[1] - mas);
    if (M.roca) for (let e = 0; e < 4; e++) for (const u of m.puentes) { const q = girar(u[0], u[1], e); h.save(); h.translate(P(q[0]), P(q[1])); h.rotate(u[2] + e * Math.PI / 2); h.fillRect(-P(u[4] / 2 + 70), -P(75 - mas), P(u[4] + 140), P(150 - mas * 2)); h.restore(); }
    h.globalCompositeOperation = 'source-over'; return h;
  };
  if (M.roca) { capa(26, '#2b1c12'); g.drawImage(tmp, 0, P(26)); capa(20, M.orilla); g.drawImage(tmp, 0, 0); capa(-6, '#8a6440'); g.drawImage(tmp, 0, -P(14)); }
  else {
    capa(M.hielo ? 10 : 24, M.orilla); g.drawImage(tmp, 0, 0); capa(0, M.agua[0]); g.drawImage(tmp, 0, 0); capa(-15, M.agua[1]); g.globalAlpha = M.lava ? .9 : .45; g.drawImage(tmp, 0, 0); g.globalAlpha = 1;
    const h = capa(-30, '#fff'); h.globalCompositeOperation = 'source-in'; h.clearRect; h.strokeStyle = M.lava ? '#fff2a8' : '#ffffff'; h.lineWidth = Math.max(1, P(7)); h.globalCompositeOperation = 'source-atop'; h.fillStyle = M.lava ? '#ffc23d' : M.hielo ? '#a9d5ee' : M.agua[1]; h.fillRect(0, 0, T, T);
    if (!chico) for (let i = 0; i < 700; i++) { const x = r() * T, y = r() * T, a = M.hielo ? r() * 3 : (r() - .5) * .5, l = P(M.hielo ? 40 + r() * 110 : 20 + r() * 40); h.globalAlpha = .5; h.beginPath(); h.moveTo(x, y); h.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); h.stroke(); }
    h.globalAlpha = 1; g.globalAlpha = .55; g.drawImage(tmp, 0, 0); g.globalAlpha = 1;
  }
  // rieles
  if (m.riel) { g.strokeStyle = '#4a3320'; g.lineWidth = P(16); for (let i = 0; i < 110; i++) { const a = i / 110 * TAU; g.beginPath(); g.moveTo(P(C + (m.riel - 36) * Math.cos(a)), P(C + (m.riel - 36) * Math.sin(a))); g.lineTo(P(C + (m.riel + 36) * Math.cos(a)), P(C + (m.riel + 36) * Math.sin(a))); g.stroke(); } g.strokeStyle = '#d6d0c6'; g.lineWidth = Math.max(1, P(8)); for (const s of [-20, 20]) { g.beginPath(); g.arc(P(C), P(C), P(m.riel + s), 0, TAU); g.stroke(); } }
  // puentes y pasarelas
  const tablon = (x, y, a, l, w, piedra) => { g.save(); g.translate(P(x), P(y)); g.rotate(a); g.fillStyle = '#0005'; g.fillRect(-P(l / 2), -P(w / 2 - 10), P(l), P(w)); g.fillStyle = piedra ? '#a9a398' : '#a8703a'; g.fillRect(-P(l / 2), -P(w / 2), P(l), P(w)); g.strokeStyle = piedra ? '#6f6a61' : '#5d3b1c'; g.lineWidth = Math.max(1, P(6)); if (!chico) for (let i = -l / 2 + 22; i < l / 2; i += 24) { g.beginPath(); g.moveTo(P(i), -P(w / 2)); g.lineTo(P(i), P(w / 2)); g.stroke(); } g.strokeRect(-P(l / 2), -P(w / 2), P(l), P(w)); g.restore(); };
  for (let e = 0; e < 4; e++) {
    for (const q of m.pasarelas) { const a = girar(...q[0], e), b = girar(...q[1], e); tablon((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), dist(a, b), 74, 0); }
    if (!M.roca) for (const u of m.puentes) { const q = girar(u[0], u[1], e); tablon(q[0], q[1], u[2] + e * Math.PI / 2, u[4] + 100, u[3] * 2.3, u[5]); }
  }
  // murallas del Volcán
  if (m.muros?.length) for (const [w, col] of [[54, '#1b1413'], [36, '#8d817a']]) for (let e = 0; e < 4; e++) for (const u of m.muros) if (!u[4]) { const p = girar(u[0], u[1], e), q = girar(u[2], u[3], e); g.lineCap = 'round'; g.strokeStyle = col; g.lineWidth = P(w); g.beginPath(); g.moveTo(P(p[0]), P(p[1])); g.lineTo(P(q[0]), P(q[1])); g.stroke(); }
  // casillas
  if (o.casillas) {
    g.lineWidth = Math.max(1.5, P(9)); g.setLineDash([P(40), P(30)]); g.strokeStyle = M.hielo ? '#23456b99' : '#ffffff80';
    for (const v of [1008, 1862]) { g.beginPath(); g.moveTo(P(v), P(150)); g.lineTo(P(v), P(C - 40)); g.moveTo(P(150), P(v)); g.lineTo(P(C - 40), P(v)); g.stroke(); }
    g.setLineDash([]);
  }
  for (let e = 0; e < 4; e++) { const a = girar(m.b[0] - 400, m.b[1] - 400, e), b = girar(m.b[0] + 400, m.b[1] + 400, e), x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]); g.fillStyle = REY[e] + (chico ? '88' : '33'); g.strokeStyle = REY[e]; g.lineWidth = P(chico ? 36 : 16); g.beginPath(); g.roundRect(P(x), P(y), P(800), P(800), P(50)); g.fill(); g.stroke(); }
  if (!chico) for (const q of m.solares) cuatro(q, (x, y) => { g.fillStyle = '#ffcf3a30'; g.strokeStyle = '#ffcf3a'; g.lineWidth = Math.max(1, P(7)); g.beginPath(); g.roundRect(P(x - 58), P(y - 58), P(116), P(116), P(14)); g.fill(); g.stroke(); });
  // modelos, de atrás hacia adelante
  const L = [];
  for (const c of m.cosas) cuatro(c, (x, y, e) => { if (chico && (c[2] == 'arbol' && (e + c[0] | 0) % 2 || c[2].startsWith('torre') || c[2] == 'pozo')) return; L.push([x, y, c[2] == 'arbol' ? M.arbol[(c[0] | 0) % M.arbol.length] : c[2], c[4] * (chico ? 1.45 : 1)]); });
  for (let e = 0; e < 4; e++) { const q = girar(m.b[0], m.b[1] - 60, e), v = girar(m.b[0] - 160, m.b[1] - 330, e); L.push([...q, 'castillo', chico ? 760 : 430]); if (!chico) L.push([...v, 'maravilla', 300]); if (!chico) for (const u of m.muros || []) if (u[4]) L.push([...girar((u[0] + u[2]) / 2, (u[1] + u[3]) / 2, e), 'puerta', 250]); }
  L.push([C, C, 'demonio', chico ? 760 : 440]);
  if (m.riel) for (const a of [.6, .6 + Math.PI]) L.push([...polar(m.riel, a), 'vagoneta', chico ? 420 : 210]);
  const borde = AZAR(9); for (let i = 0; i < (chico ? 90 : 330); i++) { const t = borde() * W, d = borde() * 120 - 20, q = [[t, d], [W - d, t], [t, W - d], [d, t]][i % 4]; if (M.roca || M.lava || M.hielo || m.todo || agua(m, [Math.min(W, Math.max(0, q[0])), Math.min(W, Math.max(0, q[1]))]) > 60) L.push([...q, M.roca ? 'rocas' : M.arbol[i % M.arbol.length], chico ? 330 : 240]); }
  L.sort((a, b) => a[1] - b[1]);
  for (const [x, y, s, t] of L) { const i = HOJA.indexOf(s); if (i < 0) continue; if (!chico) { g.fillStyle = '#0003'; g.beginPath(); g.ellipse(P(x), P(y + t * .06), P(t * .33), P(t * .14), 0, 0, TAU); g.fill(); } g.drawImage(hoja, i % 8 * 176, (i / 8 | 0) * 176, 176, 176, P(x - t / 2), P(y - t * .66), P(t), P(t)); }
  // tormenta del Lago Helado
  if (m.tormenta) { g.strokeStyle = '#5a86b5'; g.setLineDash([P(60), P(50)]); g.lineWidth = Math.max(1.5, P(12)); g.beginPath(); g.arc(P(C), P(C), P(m.tormenta), 0, TAU); g.stroke(); g.setLineDash([]); const q = polar(m.tormenta, -1.2); g.lineWidth = Math.max(2, P(20)); for (let i = 1; i < 5; i++) { g.strokeStyle = ['', '#ffffff', '#c9def0', '#8fb4d6', '#5a86b5'][i]; g.beginPath(); g.arc(P(q[0]), P(q[1]), P(i * 155), i, i + 4.6); g.stroke(); } }
  // noche del Pantano: la luz sale de los faroles, las bases y el altar
  if (M.noche) { tmp.width = tmp.height = T; const h = tmp.getContext('2d'); h.fillStyle = '#0a1420'; h.globalAlpha = .62; h.fillRect(0, 0, T, T); h.globalAlpha = 1; h.globalCompositeOperation = 'destination-out'; const luz = (x, y, R) => { const q = h.createRadialGradient(P(x), P(y), 0, P(x), P(y), P(R)); q.addColorStop(0, '#000'); q.addColorStop(.5, '#000a'); q.addColorStop(1, '#0000'); h.fillStyle = q; h.fillRect(P(x - R), P(y - R), P(R * 2), P(R * 2)); }; luz(C, C, 620); for (const c of m.cosas) if (c[2] == 'farol') cuatro(c, (x, y) => luz(x, y, 440)); cuatro(m.b, (x, y) => luz(x, y, 760)); cuatro(m.dr, (x, y) => luz(x, y, 420)); g.drawImage(tmp, 0, 0); }
  // nombres
  if (o.nombres) {
    const f = Math.max(12 * (o.dpr || 1), T / 62); g.font = `700 ${f}px "Alegreya Sans",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const et = (x, y, t, bg, col) => { const w = g.measureText(t).width + f * .8; x = Math.min(T - w / 2 - 4, Math.max(w / 2 + 4, P(x))); y = Math.min(T - f, P(y)); g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2, y - f * .68, w, f * 1.36, f * .3); g.fill(); g.fillStyle = col; g.fillText(t, x, y + f * .04); };
    for (let e = 0; e < 4; e++) { const q = girar(...m.b, e); et(q[0], q[1] + (M.muralla ? 560 : 425), e ? 'Rival ' + e : 'Tú', REY[e], '#fff'); const d = girar(...m.dr, e); et(d[0], d[1] + 150, 'Dragón', '#1d130ce0', '#ffb3a0'); }
    const ROL = { forja: 'Forja', oso: 'Guarida del oso', santuario: 'Santuario', ladrones: 'Ladrones' };   // solo los de tu lado, para no llenar el mapa de letras
    if (cv.clientWidth > 480) for (const c of m.cosas) if (ROL[c[2]]) et(c[0], c[1] + 115, ROL[c[2]], '#1d130ce0', '#f6ecd9');
    if (cv.clientWidth > 480) for (const c of m.cosas) if (c[2] == 'taller') cuatro(c, (x, y) => et(x, y + 120, 'Taller', '#1d130ce0', '#f6ecd9'));
    et(C, C + 190, 'Demonio y altar', '#1d130ce0', '#ffcf3a');
  }
}
function cuatro(c, f) { for (let e = 0; e < 4; e++) { const q = girar(c[0], c[1], e); f(q[0], q[1], e); } }
