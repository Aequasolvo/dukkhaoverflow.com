// Mapas para 4 reyes: formas de cada mapa y cómo se dibujan.
// Todo se describe para el rey 0 (arriba a la izquierda) y se copia girado a los otros 3.
const C = 2520, W = 5040, TAU = Math.PI * 2;
const girar = (x, y, e) => e == 0 ? [x, y] : e == 1 ? [2 * C - y, x] : e == 2 ? [2 * C - x, 2 * C - y] : [y, 2 * C - x];
const REY = ['#3d7cf2', '#d93a2b', '#3fae3a', '#8a3fd1'];
const COLS = [580, 1290, 2000];
const casilla = c => c == 8 ? [1850, 1850] : [COLS[c % 3], COLS[c / 3 | 0]];
const DCAS = ['la esquina de afuera, lo más lejos del Demonio', 'contra el borde', 'contra el borde y pegada al vecino', 'contra el borde', 'al centro del cuadrante', 'pegada al vecino', 'contra el borde y pegada al otro vecino', 'pegada al otro vecino', 'pegada al Demonio'];

const AZAR = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const polar = (r, a) => [C + r * Math.cos(a), C + r * Math.sin(a)];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const NORTE = -Math.PI / 2, DIAG = -3 * Math.PI / 4;
const linea = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

// ---------------------------------------------------------------- formas de los bocetos
// Cada función recibe (m, r, b): m = lo que se va armando, r = azar, b = centro de la base.
const F = {
  cruz: (o = {}) => (m, r) => {
    const amp = (30 + r() * 45) * (r() < .5 ? 1 : -1), on = 2 + (r() * 3 | 0), r0 = o.r0 ?? 262;
    const p = linea(60, k => [C + amp * Math.sin(Math.PI * on * k), C - r0 - (C + 200 - r0) * k]);
    m.rios.push([p, o.w ?? 34]);
    if (r0 && !o.sinIsla) foso(m, r0, o.w ?? 28);
    if (o.pasos) pasos(m, p, r, 3, o.w ?? 34);
  },
  remolino: (o = {}) => (m, r) => {
    const g = (.4 + r() * .3) * (r() < .5 ? 1 : -1), r0 = 262;
    const p = linea(60, k => polar(r0 + (C + 120 - r0) * k, NORTE + g * Math.sin(Math.PI * Math.min(1, k * 1.05))));
    m.rios.push([p, o.w ?? 34]); foso(m, r0, o.w ?? 28); pasos(m, p, r, 3, o.w ?? 34);
  },
  anillo: (o = {}) => (m, r, b) => {   // un cinturón alrededor del centro
    const R = o.R + r() * 80, w = o.w;
    m.lagos.push([C, C, R + w]); m.tierras.push([[[C, C]], R - w]); m.rc = R + w;
    if (o.puentes) { m.puentes.push([...polar(R, DIAG), Math.PI / 4, 60, w * 2, 1]); if (o.puentes > 1) m.puentes.push([...polar(R, NORTE), Math.PI / 2, 44, w * 2, 0]); }
    if (o.brazos) { const p = linea(40, k => polar(R + (900 + r() * 6) * k, NORTE + .16 * Math.sin(k * 7))); m.rios.push([p, 40]); }
  },
  lago: (o = {}) => (m, r) => {
    const R = o.R + r() * 120; m.lagos.push([C, C, R]); m.rc = 0;
    if (o.isla) { m.tierras.push([[[C, C]], o.isla]); m.rc = o.isla; for (const a of [DIAG, NORTE]) m.tierras.push([[polar(o.isla - 40, a), polar(R + 40, a)], a == DIAG ? 60 : 44]); }
  },
  charcos: (o = {}) => (m, r, b) => {   // lagunas, pilares o cráteres repartidos
    const l = []; m.rc = 200;
    for (let i = 0; i < 3000 && l.length < o.n; i++) {
      const rr = o.a + r() * (o.b - o.a), p = [300 + r() * (C - 100), 300 + r() * (C - 100)];
      if (dBase(b, p) < rr + 110 || dist(p, [C, C]) < rr + (o.libre ?? 480)) continue;
      if (l.concat([[p, rr]]).every(q => [0, 1, 2, 3].every(e => { const d = dist(girar(...q[0], e), p); return d < 1 || d > rr + q[1] + (o.sep ?? 210); }))) l.push([p, rr]);
    }
    for (const [p, rr] of l) { m.lagos.push([...p, rr]); const a = r() * TAU, r2 = rr * (.5 + r() * .25), q = [p[0] + Math.cos(a) * rr * .8, p[1] + Math.sin(a) * rr * .8]; if (dBase(b, q) > r2 + 80 && dist(q, [C, C]) > r2 + 440) m.lagos.push([...q, r2]); }
  },
  fosos: (o = {}) => (m, r, b) => {   // cada base encerrada, con 3 o 4 pasos
    const R = 700 + r() * 50, al = Math.atan2(C - b[1], C - b[0]); m.rc = 200;
    const p = linea(72, k => [b[0] + R * Math.cos(al + k * TAU), b[1] + R * Math.sin(al + k * TAU)]);
    m.rios.push([p, o.w ?? 34]);
    for (const j of [0, -1.05, 1.05, Math.PI]) { const a = al + j + (r() - .5) * .2, q = [b[0] + R * Math.cos(a), b[1] + R * Math.sin(a)]; if (q[0] > 220 && q[1] > 220) m.puentes.push([...q, a, 40, (o.w ?? 34) * 2, j == 0 ? 1 : 0]); }
  },
  cuatroLagos: (o = {}) => (m, r) => {
    const k = 1150 + r() * 250; m.lagos.push([C + (r() - .5) * 120, C - k, o.R + r() * 60]); m.lagos.push([C + (r() - .5) * 200, C - k - 330, o.R * .7]); m.rc = 200;
  },
  islas: (o = {}) => (m, r, b) => {   // todo agua menos las islas, unidas por pasarelas
    m.todo = true; m.rc = 430;
    m.tierras.push([[[C, C]], 430]); m.tierras.push([[b, b], 640]);
    const l = [[b, 640], [[C, C], 430]];
    for (let i = 0; i < 4000 && l.length < 2 + o.n; i++) {
      const rr = 235 + r() * 110, p = [330 + r() * (C - 100), 330 + r() * (C - 100)];
      if (l.concat([[p, rr]]).every(q => [0, 1, 2, 3].every(e => { const d = dist(girar(...q[0], e), p); return d < 1 || d > rr + q[1] + 90; }))) { l.push([p, rr]); m.tierras.push([[p], rr]); }
    }
    const todas = []; l.forEach((q, i) => { for (let e = 0; e < (i == 1 ? 1 : 4); e++) todas.push([girar(...q[0], e), q[1]]); });
    const une = (a, b2) => { const d = dist(a[0], b2[0]), u = [(b2[0][0] - a[0][0]) / d, (b2[0][1] - a[0][1]) / d]; m.pasarelas.push([[a[0][0] + u[0] * (a[1] - 30), a[0][1] + u[1] * (a[1] - 30)], [b2[0][0] - u[0] * (b2[1] - 30), b2[0][1] - u[1] * (b2[1] - 30)]]); };
    // pares posibles, del más corto al más largo; ninguna pasarela pasa por encima de otra isla
    const pares = [], hechas = l.map(() => 0);
    l.forEach((q, i) => { if (i != 1) for (const t of todas) { const d = dist(t[0], q[0]); if (d > 1 && todas.every(o => o === t || dist(o[0], q[0]) < 1 || dist(o[0], t[0]) < 1 || seg(o[0], q[0], t[0]) > o[1] + 45)) pares.push([d - t[1] - q[1], q, t, i]); } });
    pares.sort((x, y) => x[0] - y[0]);
    const cual = p => todas.findIndex(t => dist(t[0], p) < 1), pa = todas.map((_, i) => i), raiz = i => pa[i] == i ? i : raiz(pa[i]);
    const junta = (q, t) => { for (let e = 0; e < 4; e++) pa[raiz(cual(girar(...q[0], e)))] = raiz(cual(girar(...t[0], e))); };
    const usada = new Set(), clave = (q, t) => [0, 1, 2, 3].map(e => [girar(...q[0], e), girar(...t[0], e)].map(p => p.map(Math.round).join()).sort().join('|')).sort()[0];
    const hace = x => { const k = clave(x[1], x[2]); if (usada.has(k)) return; usada.add(k); une(x[1], x[2]); junta(x[1], x[2]); hechas[x[3]]++; };
    for (const x of pares) if (x[0] < 700 && hechas[x[3]] < (x[3] ? 2 : 3)) hace(x);
    for (const x of pares) if (raiz(cual(x[1][0])) != raiz(cual(x[2][0]))) hace(x);   // que no quede ninguna isla suelta
    m.suelta = new Set(todas.map((_, i) => raiz(i))).size > 1;
    m.islas = l;
  },
};
const foso = (m, R, w) => { m.lagos.push([C, C, R + w]); m.tierras.push([[[C, C]], R - w]); m.puentes.push([...polar(R, DIAG), Math.PI / 4, 46, w * 2, 1]); m.rc = R + w; };
function pasos(m, p, r, n, w) {
  for (let i = 0; i < n; i++) for (let j = 0; j < 40; j++) {
    const k = Math.min(.9, Math.max(.1, .1 + .74 * (i + .2 + r() * .6) / n + (j / 40) * (r() - .5))), h = Math.round(k * 60), q = p[h];
    if (q[1] < 200 || dBase(m.b, q) < 80 || m.puentes.some(u => [0, 1, 2, 3].some(e => dist(girar(u[0], u[1], e), q) < 240))) continue;
    m.puentes.push([...q, Math.atan2(p[h + 1][1] - p[h - 1][1], p[h + 1][0] - p[h - 1][0]) + Math.PI / 2, 36, w * 2, i == 0 ? 1 : 0]); break;
  }
}

const MAPAS = {
  valle: { nombre: "Valle de las Coronas", rey: 'del Rey Rufián', real: 1, arbol: ['ar_valle'], suelo: '#4c8a37', mancha: '#5f9e44', orilla: '#cbb98a', agua: ['#2c6b9c', '#4d94bf'], formas: [
    ['cruz', 'Cruz', 'El río separa los 4 cuadrantes. Se pelea por los puentes, 2 o 3 con cada vecino.'],
    ['remolino', 'Remolino', 'Los 4 ríos giran hacia el mismo lado, así que con un vecino chocas antes que con el otro.'],
    ['lago', 'Lago central', 'El altar queda en una isla grande. Entre vecinos no hay agua: llegar al centro cuesta, atacarse no.'],
    ['fosos', 'Fosos', 'Cada base queda dentro de su propio río y el centro es campo abierto. Buena para defender.'],
    ['brazos', 'Dos brazos', 'Entre cada par de vecinos hay una franja neutral, con el dragón adentro.'],
    ['lagunas', 'Lagunas', 'Sin río ni puentes: se pasa por entre las lagunas y te pueden llegar por cualquier lado.']] },
  minas: { nombre: 'Minas del Barón', rey: 'del Rey Codicia', arbol: ['ar_minas', 'ar_minas2'], suelo: '#a5794a', mancha: '#b98c58', roca: 1, orilla: '#6d4d30', agua: ['#3d2a1c', '#5b4029'], jefe: 'm_minas', formas: [
    ['cruz', 'Cañones', 'Paredes de roca separan a los reyes y solo hay 3 pasos por lado, además del centro. Las 2 vagonetas de oro dan vueltas alrededor del altar.', F.cruz({ w: 62, pasos: 1, r0: 700, sinIsla: 1 }), 640],
    ['cavernas', 'Cavernas', 'Cada base está dentro de una caverna con 3 o 4 bocas. Se defiende bien, pero el oro queda afuera.', F.fosos({ w: 58 }), 600],
    ['pilares', 'Pilares', 'Grandes rocas sueltas. No hay paredes largas, pero sí muchos rincones para emboscar.', F.charcos({ n: 6, a: 130, b: 240, libre: 640 }), 560],
    ['boveda', 'Gran bóveda', 'Un muro redondo encierra el altar, con 8 entradas. Las vagonetas dan vueltas adentro.', F.anillo({ R: 850, w: 62, puentes: 2 }), 620]],
    extra: (m, r) => { pon(m, r, 'mina', 2, 150, 210); } },
  pantano: { nombre: 'Pantano Sombrío', rey: 'del Rey Sombrío', noche: 1, arbol: ['ar_pantano', 'ar_pantano2'], suelo: '#55683a', mancha: '#64783f', orilla: '#77704a', agua: ['#1c3a35', '#2f5a4c'], jefe: 'm_pantano', formas: [
    ['islas', 'Archipiélago', 'Todo es agua menos las islas. Se avanza de isla en isla por pasarelas angostas.', F.islas({ n: 6 })],
    ['canales', 'Canales', 'Canales anchos y torcidos separan a los reyes. Los puentes son pocos y a oscuras.', F.remolino({ w: 62 })],
    ['cienagas', 'Ciénagas', 'Muchos charcos grandes. Los faroles marcan los pasos seguros.', F.charcos({ n: 7, a: 170, b: 290, sep: 190 })],
    ['isla', 'Isla del altar', 'Un pantano enorme rodea el altar y se entra por 8 calzadas.', F.lago({ R: 960, isla: 420 })]],
    extra: (m, r) => { pon(m, r, 'farol', 5, 90, 110, 430); pon(m, r, 'lapidas', 1, 150, 150); } },
  hielo: { nombre: 'Lago Helado', rey: 'de la Reina Escarcha', arbol: ['ar_hielo'], suelo: '#dbe6ef', mancha: '#eaf1f7', hielo: 1, orilla: '#ffffff', agua: ['#8fc4e4', '#b9def2'], jefe: 'm_hielo', formas: [
    ['gran', 'Gran lago', 'Un solo lago congelado al centro, con el altar encima. Se cruza a pie y más rápido que por la nieve.', F.lago({ R: 1080 })],
    ['cuatro', 'Cuatro lagos', 'Un lago congelado entre cada par de vecinos: el atajo para atacarse.', F.cuatroLagos({ R: 440 })],
    ['rio', 'Río congelado', 'Un río helado en cruz, sin puentes. Sirve de camino rápido hacia el altar.', F.cruz({ w: 120, r0: 0 })],
    ['anillo', 'Anillo de hielo', 'Una pista de hielo rodea el altar: el que la controla llega primero a todos lados.', F.anillo({ R: 850, w: 150 })]],
    extra: (m, r) => { pon(m, r, 'cristal', 3, 120, 130); m.tormenta = 1500 + r() * 200; } },
  volcan: { nombre: 'Volcán del Tirano', rey: 'del Rey Tirano', arbol: ['ar_volcan'], suelo: '#51443f', mancha: '#5e4f48', orilla: '#2a1d1a', agua: ['#f0560f', '#ffb02e'], lava: 1, jefe: 'm_volcan', muralla: 1, formas: [
    ['anillo', 'Anillo de lava', 'La lava rodea el altar y solo se entra por 4 puentes, uno por rey.', F.anillo({ R: 520, w: 72, puentes: 1, brazos: 1 })],
    ['rios', 'Ríos de lava', 'Ríos de lava en cruz. A cada vecino se llega por 3 puentes o pasando por el altar.', F.cruz({ w: 46, pasos: 1 })],
    ['remolino', 'Remolino de lava', 'La lava baja girando desde el centro. Un vecino queda más a mano que el otro.', F.remolino({ w: 46 })],
    ['crateres', 'Cráteres', 'Pozos de lava repartidos, sin puentes. Las murallas son la única defensa.', F.charcos({ n: 6, a: 130, b: 230 })]],
    extra: (m, r) => { pon(m, r, 'respiradero', 3, 130, 150); } },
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
function pon(m, r, k, n, radio, tam, sep = 260) {
  for (let i = 0, h = 0; i < 900 && h < n; i++) {
    const p = [260 + r() * (C - 200), 260 + r() * (C - 200)];
    if (dBase(m.b, p) < radio * .6 || agua(m, p) < (m.hielo ? (k == 'arbol' || k == 'cristal' ? 70 : -9e3) : radio * .55) || !lejos(m, p, sep * .62) || dist(p, [C, C]) < m.rc + 130 || enPuente(m, p, 150) || enRiel(m, p)) continue;
    m.cosas.push([...p, k, radio * .5, tam]); h++;
  }
}
const enPuente = (m, p, r) => m.puentes.some(u => [0, 1, 2, 3].some(e => dist(girar(u[0], u[1], e), p) < r));
const enRiel = (m, p) => m.riel && Math.abs(dist(p, [C, C]) - m.riel) < 110;

// ---------------------------------------------------------------- arma un boceto; null si la base no calza
function boceto(id, f, c, n) {
  const M = MAPAS[id], b = casilla(c), fo = M.formas[f];
  for (let k = 0; k < 14; k++) {
    const r = AZAR(n * 7919 + f * 101 + c * 13 + k * 977 + id.length * 31);
    const m = { b, rios: [], lagos: [], tierras: [], puentes: [], pasarelas: [], cosas: [], rc: 200, hielo: M.hielo, riel: fo[4] };
    fo[3](m, r, b);
    let ok = !m.suelta;
    for (let i = 0; i < 25 && ok; i++) ok = agua(m, [b[0] + ((i % 5) / 2 - 1) * 375, b[1] + ((i / 5 | 0) / 2 - 1) * 375]) > (M.hielo ? 0 : M.muralla ? 70 : 25);
    if (m.riel && dBase(b, polar(m.riel, DIAG)) < 90) ok = false;
    if (m.rc && dBase(b, polar(Math.max(m.rc, 330), DIAG)) < 40) ok = false;
    if (!ok) continue;
    if (dBase(b, [C, C]) < 330) continue;
    // dragón: donde queda parejo entre el rey 0 y el 1
    let dr = null; const b1 = girar(...b, 1), b2 = girar(...b, 2), b3 = girar(...b, 3);
    for (let i = 0; i < 5000 && !dr; i++) {
      const p = [330 + r() * (W - 660), 330 + r() * (W - 660)], d0 = dist(p, b), d1 = dist(p, b1);
      if (Math.abs(d0 - d1) > (i < 2500 ? .06 : .22) * Math.max(d0, d1) || Math.min(dist(p, b2), dist(p, b3)) < Math.max(d0, d1) * 1.1) continue;
      if (dBase(b, p) < 420 || dist(p, [C, C]) < Math.max(760, m.rc + 330) || (!M.hielo && agua(m, p) < 150) || enPuente(m, p, 210) || dist(p, girar(...p, 1)) < 700) continue;
      dr = p;
    }
    if (!dr) continue;
    m.dr = dr; m.cosas.push([...dr, 'dragon', 170, 330]);
    const torre = (s, R, t) => { for (let i = 0; i < 140; i++) { const a = r() * TAU, p = [s[0] + R * Math.cos(a), s[1] + R * Math.sin(a)]; if ((M.hielo || agua(m, p) > 40) && dBase(b, p) > 70 && lejos(m, p, s[0] == C ? 170 : 20) && !enPuente(m, p, 130) && !enRiel(m, p)) { m.cosas.push([...p, t, 40, 190]); return; } } };
    torre([C, C], 390, 'torre_arqueros'); torre([C, C], 390, 'torre_mago');
    for (const t of ['torre_arqueros', 'torre_arqueros', 'torre_mago', 'torre_mago']) torre(dr, t == 'torre_mago' ? 332 : 390, t);
    const al = Math.atan2(C - b[1], C - b[0]);
    for (const [j, t] of [[-1.5, 'torre_musgo'], [1.5, 'torre_musgo'], [0, 'torre']]) for (let i = 0; i < 80; i++) { const a = al + j + (r() - .5) * 1.4, R = t == 'torre' ? 800 + r() * 200 : 560 + r() * 200, p = [b[0] + R * Math.cos(a), b[1] + R * Math.sin(a)]; if (p[0] > 200 && p[1] > 200 && (M.hielo || agua(m, p) > 40) && dBase(b, p) > 40 && lejos(m, p, 150) && !enPuente(m, p, 130) && !enRiel(m, p) && dist(p, [C, C]) > m.rc + 60) { m.cosas.push([...p, t, 40, 180]); break; } }
    const tipos = [M.jefe, M.jefe, 'cementerio', 'cementerio', 'roca', 'aire', id == 'hielo' ? 'agua' : 'lava', id == 'volcan' ? 'lava' : 'agua'];
    if (m.islas) {   // en el Archipiélago, los campamentos van en las islas
      const l = m.islas.slice(2).filter(q => dist(q[0], [C, C]) > 700 && [0, 1, 2, 3].every(e => dist(q[0], girar(...dr, e)) > 400));
      l.forEach((q, i) => { const a = r() * TAU, h = q[1] * .32; for (const s of [1, -1]) { const t = tipos[(i * 2 + (s < 0)) % 8], p = [q[0][0] + s * h * Math.cos(a), q[0][1] + s * h * Math.sin(a)]; m.cosas.push([...p, t, 60, 230]); } m.cosas.push([q[0][0] + (q[1] - 45) * Math.cos(a + 1.5), q[0][1] + (q[1] - 45) * Math.sin(a + 1.5), 'farol', 20, 110]); });
    } else for (const t of tipos) pon(m, r, t, 1, 190, 230, 560);
    M.extra(m, r);
    pon(m, r, 'arbol', 26, 60, id == 'hielo' ? 210 : 190, 150);
    m.solares = [[260, -290], [320, -40], [-330, -50], [-330, 200]].map(q => [b[0] + q[0], b[1] + q[1]]);
    return m;
  }
  return null;
}
// Un mapa del juego (valle.json) con la misma forma que un boceto.
const DET = { goblins: 'goblins', cementerio: 'cementerio', agua: 'agua', roca: 'roca', lava: 'lava', aire: 'aire' };
function delJuego(d) {
  const m = { b: d.b, rios: d.rios, lagos: d.lagos, tierras: d.tierras, puentes: d.pu, pasarelas: [], cosas: [], solares: d.so, seg: d.seg, dr: d.dr };
  m.cosas.push([...d.dr, 'dragon', 0, 330]);
  for (const t of d.to) m.cosas.push([t[0], t[1], t[2], 0, t[2].startsWith('torre_m') && t[2] != 'torre_mago' ? 180 : 190]);
  for (const z of d.zo) m.cosas.push([z[0], z[1], DET[z[2]], 0, 230]);
  for (const o of d.ob) if (o[2] == 'bosque') m.cosas.push([o[0], o[1], 'arbol', 0, 210]); else if (o[2] == 'pozo') m.cosas.push([o[0], o[1], 'pozo', 0, 110]);
  return m;
}

// ---------------------------------------------------------------- dibujo
const HOJA = ['castillo', 'maravilla', 'torre_arqueros', 'torre_mago', 'torre_musgo', 'torre', 'pozo', 'vagoneta', 'mina', 'farol', 'respiradero', 'puerta', 'cristal', 'hongo', 'lapidas', 'rocas', 'ar_valle', '', 'ar_minas', 'ar_minas2', 'ar_pantano', 'ar_pantano2', 'ar_hielo', 'ar_volcan', 'demonio', 'dragon', 'goblins', 'cementerio', 'agua', 'roca', 'lava', 'aire', 'm_minas', 'm_pantano', 'm_hielo', 'm_volcan'];
const hoja = new Image();
const CLARO = { goblins: '#8a7a3f', cementerio: '#77776f', lava: '#3a231a', roca: '#6d6a50', aire: '#79a067', agua: '#4f8f86', m_minas: '#7d5834', m_pantano: '#3d4a2a', m_hielo: '#b8c9d8', m_volcan: '#33261f' };
let tmp = null;

function dibuja(cv, id, m, o = {}) {
  const T = cv.width, k = T / W, M = MAPAS[id], g = cv.getContext('2d'), P = v => v * k, chico = T < 420;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = M.suelo; g.fillRect(0, 0, T, T);
  const r = AZAR(5);
  g.fillStyle = M.mancha; g.globalAlpha = .28;
  for (let i = 0; i < (chico ? 40 : 170); i++) { g.beginPath(); g.ellipse(r() * T, r() * T, P(60 + r() * 190), P(40 + r() * 120), r() * 3, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
  for (const c of m.cosas) if (CLARO[c[2]]) cuatro(c, (x, y) => { const q = g.createRadialGradient(P(x), P(y), 0, P(x), P(y), P(150)); q.addColorStop(0, CLARO[c[2]] + 'e0'); q.addColorStop(.7, CLARO[c[2]] + 'a0'); q.addColorStop(1, CLARO[c[2]] + '00'); g.fillStyle = q; g.fillRect(P(x - 150), P(y - 150), P(300), P(300)); });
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
  if (M.muralla) for (let e = 0; e < 4; e++) { const R = 455, b = m.b; g.strokeStyle = '#241c1a'; g.lineCap = 'round'; const lado = (a, c2) => { const p = girar(...a, e), q = girar(...c2, e); for (const [w, col] of [[54, '#1b1413'], [36, '#8d817a']]) { g.strokeStyle = col; g.lineWidth = P(w); g.beginPath(); g.moveTo(P(p[0]), P(p[1])); g.lineTo(P(q[0]), P(q[1])); g.stroke(); } }; const x0 = Math.max(150, b[0] - R), y0 = Math.max(150, b[1] - R), x1 = b[0] + R, y1 = b[1] + R; lado([x0, y1], [b[0] - 105, y1]); lado([b[0] + 105, y1], [x1, y1]); lado([x1, y0], [x1, b[1] - 105]); lado([x1, b[1] + 105], [x1, y1]); if (b[0] - R > 200) lado([x0, y0], [x0, y1]); if (b[1] - R > 200) lado([x0, y0], [x1, y0]); }
  // casillas
  if (o.casillas) {
    g.lineWidth = Math.max(1.5, P(9)); g.setLineDash([P(40), P(30)]); g.strokeStyle = M.hielo ? '#23456b99' : '#ffffff80';
    for (const v of [935, 1645]) { g.beginPath(); g.moveTo(P(v), P(150)); g.lineTo(P(v), P(C - 40)); g.moveTo(P(150), P(v)); g.lineTo(P(C - 40), P(v)); g.stroke(); }
    g.setLineDash([]);
  }
  for (let e = 0; e < 4; e++) { const a = girar(m.b[0] - 400, m.b[1] - 400, e), b = girar(m.b[0] + 400, m.b[1] + 400, e), x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]); g.fillStyle = REY[e] + (chico ? '88' : '33'); g.strokeStyle = REY[e]; g.lineWidth = P(chico ? 36 : 16); g.beginPath(); g.roundRect(P(x), P(y), P(800), P(800), P(50)); g.fill(); g.stroke(); }
  if (!chico) for (const q of m.solares) cuatro(q, (x, y) => { g.fillStyle = '#ffcf3a30'; g.strokeStyle = '#ffcf3a'; g.lineWidth = Math.max(1, P(7)); g.beginPath(); g.roundRect(P(x - 58), P(y - 58), P(116), P(116), P(14)); g.fill(); g.stroke(); });
  // modelos, de atrás hacia adelante
  const L = [];
  for (const c of m.cosas) cuatro(c, (x, y, e) => { if (chico && (c[2] == 'arbol' && (e + c[0] | 0) % 2 || c[2].startsWith('torre') || c[2] == 'pozo')) return; L.push([x, y, c[2] == 'arbol' ? M.arbol[(c[0] | 0) % M.arbol.length] : c[2], c[4] * (chico ? 1.45 : 1)]); });
  for (let e = 0; e < 4; e++) { const q = girar(m.b[0], m.b[1] - 60, e), v = girar(m.b[0] - 160, m.b[1] - 330, e); L.push([...q, 'castillo', chico ? 760 : 430]); if (!chico) L.push([...v, 'maravilla', 300]); if (M.muralla && !chico) L.push([...girar(m.b[0], m.b[1] + 455, e), 'puerta', 250], [...girar(m.b[0] + 455, m.b[1], e), 'puerta', 250]); }
  L.push([C, C, 'demonio', chico ? 760 : 440]);
  if (m.riel) for (const a of [.6, .6 + Math.PI]) L.push([...polar(m.riel, a), 'vagoneta', chico ? 420 : 210]);
  const borde = AZAR(9); for (let i = 0; i < (chico ? 90 : 330); i++) { const t = borde() * W, d = borde() * 120 - 20, q = [[t, d], [W - d, t], [t, W - d], [d, t]][i % 4]; if (M.roca || M.lava || M.hielo || m.todo || agua(m, [Math.min(W, Math.max(0, q[0])), Math.min(W, Math.max(0, q[1]))]) > 60) L.push([...q, M.roca ? 'rocas' : M.arbol[i % M.arbol.length], chico ? 330 : 240]); }
  L.sort((a, b) => a[1] - b[1]);
  for (const [x, y, s, t] of L) { const i = HOJA.indexOf(s); if (i < 0) continue; if (!chico) { g.fillStyle = '#0003'; g.beginPath(); g.ellipse(P(x), P(y + t * .06), P(t * .33), P(t * .14), 0, 0, TAU); g.fill(); } g.drawImage(hoja, i % 8 * 176, (i / 8 | 0) * 176, 176, 176, P(x - t / 2), P(y - t * .66), P(t), P(t)); }
  // tormenta del Lago Helado
  if (m.tormenta) { g.strokeStyle = '#5a86b5'; g.setLineDash([P(60), P(50)]); g.lineWidth = Math.max(1.5, P(12)); g.beginPath(); g.arc(P(C), P(C), P(m.tormenta), 0, TAU); g.stroke(); g.setLineDash([]); const q = polar(m.tormenta, -1.2); g.lineWidth = Math.max(2, P(20)); for (let i = 1; i < 5; i++) { g.strokeStyle = ['', '#ffffff', '#c9def0', '#8fb4d6', '#5a86b5'][i]; g.beginPath(); g.arc(P(q[0]), P(q[1]), P(i * 62), i, i + 4.6); g.stroke(); } }
  // noche del Pantano: la luz sale de los faroles, las bases y el altar
  if (M.noche) { tmp.width = tmp.height = T; const h = tmp.getContext('2d'); h.fillStyle = '#0a1420'; h.globalAlpha = .62; h.fillRect(0, 0, T, T); h.globalAlpha = 1; h.globalCompositeOperation = 'destination-out'; const luz = (x, y, R) => { const q = h.createRadialGradient(P(x), P(y), 0, P(x), P(y), P(R)); q.addColorStop(0, '#000'); q.addColorStop(.5, '#000a'); q.addColorStop(1, '#0000'); h.fillStyle = q; h.fillRect(P(x - R), P(y - R), P(R * 2), P(R * 2)); }; luz(C, C, 620); for (const c of m.cosas) if (c[2] == 'farol') cuatro(c, (x, y) => luz(x, y, 440)); cuatro(m.b, (x, y) => luz(x, y, 760)); cuatro(m.dr, (x, y) => luz(x, y, 420)); g.drawImage(tmp, 0, 0); }
  // nombres
  if (o.nombres) {
    const f = Math.max(12 * (o.dpr || 1), T / 62); g.font = `700 ${f}px "Alegreya Sans",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const et = (x, y, t, bg, col) => { const w = g.measureText(t).width + f * .8; x = Math.min(T - w / 2 - 4, Math.max(w / 2 + 4, P(x))); y = Math.min(T - f, P(y)); g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2, y - f * .68, w, f * 1.36, f * .3); g.fill(); g.fillStyle = col; g.fillText(t, x, y + f * .04); };
    for (let e = 0; e < 4; e++) { const q = girar(...m.b, e); et(q[0], q[1] + (M.muralla ? 560 : 425), e ? 'Rival ' + e : 'Tú', REY[e], '#fff'); const d = girar(...m.dr, e); et(d[0], d[1] + 150, 'Dragón', '#1d130ce0', '#ffb3a0'); }
    et(C, C + 190, 'Demonio y altar', '#1d130ce0', '#ffcf3a');
  }
}
function cuatro(c, f) { for (let e = 0; e < 4; e++) { const q = girar(c[0], c[1], e); f(q[0], q[1], e); } }
