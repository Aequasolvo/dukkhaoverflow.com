// Generador de mapas de la página. Los mapas se arman y se dibujan en mapas.js (copiado del visor de mapas del juego).
// El Valle de las Coronas saca los suyos de valle.json (mapas exportados del juego); los demás reinos se arman aquí mismo.
{
const $ = i => document.getElementById(i);
const IDS = Object.keys(MAPAS);
// Casillas donde la base no cabe, por forma (en el orden de MAPAS). El Valle lo sabe por sus datos.
const NO_CABE = {
  minas: [[8], [8], [8], [5, 7, 8]],
  pantano: [[8], [8], [], [5, 7, 8]],
  hielo: [[5, 7, 8], [2, 5, 6, 7, 8], [], [5, 7, 8]],
  volcan: [[5, 7, 8], [], [8], []],
};
const S = { id: 'valle', f: 0, c: 0, n: 1 };
let juego = [], turno = 0;

const delValle = (f, c) => juego.filter(d => d.f == MAPAS.valle.formas[f][0] && d.c == c);
const cabe = (id, f, c) => MAPAS[id].real ? delValle(f, c).length > 0 : !NO_CABE[id][f].includes(c);
const casillas = (id, f) => [...Array(9).keys()].filter(c => cabe(id, f, c));
const uno = l => l[Math.random() * l.length | 0];
const variante = (id, f, c) => MAPAS[id].real ? 1 + (Math.random() * delValle(f, c).length | 0) : 1 + (Math.random() * 9999 | 0);
const arma = (id, f, c, n) => MAPAS[id].real ? delJuego(delValle(f, c)[n - 1]) : boceto(id, f, c, n);

let actual = null;
function dibujar() {
  const cv = $('gm-mapa'), dpr = Math.min(2, devicePixelRatio || 1), T = Math.round(cv.clientWidth * dpr);
  if (!T || !actual) return;
  if (cv.width != T) cv.width = cv.height = T;
  dibuja(cv, S.id, actual, { nombres: true, dpr });
}
// Arma el mapa pedido. Si esa variante no resulta, prueba con otras.
function generar(o = {}) {
  Object.assign(S, o);
  if (!cabe(S.id, S.f, S.c)) S.c = uno(casillas(S.id, S.f));
  const antes = actual && [S.id, S.f, S.c].join() == actual.clave ? S.n : 0;
  let m = null;
  for (let i = 0; i < 25 && !m; i++) {
    const n = variante(S.id, S.f, S.c);
    if (n == antes) continue;
    m = arma(S.id, S.f, S.c, n);
    S.n = n;
  }
  if (!m) return;
  actual = m; actual.clave = [S.id, S.f, S.c].join();
  textos(); dibujar();
}
function textos() {
  const M = MAPAS[S.id], fo = M.formas[S.f];
  $('gm-reinos').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.i == S.id));
  $('gm-formas').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f == S.f));
  $('gm-casillas').querySelectorAll('button').forEach((b, c) => { b.setAttribute('aria-pressed', c == S.c); b.disabled = !cabe(S.id, S.f, c); });
  $('gm-nombre').textContent = `${M.nombre}: ${fo[1]}`;
  $('gm-texto').textContent = fo[2];
  $('gm-marca').textContent = M.real ? 'Mapa del juego' : 'Boceto en desarrollo';
  $('gm-marca').className = M.real ? '' : 'boceto';
  $('gm-numero').textContent = `Variante ${S.n}`;
  $('gm-mapa').setAttribute('aria-label', `${M.nombre}, forma ${fo[1]}, visto desde arriba. Tu base está en ${DCAS[S.c]}.`.replace('en contra', 'contra').replace('en al ', 'al ').replace('en pegada', 'pegada'));
}
// Las miniaturas de las formas se hacen de a una, para no trabar la página
function formas() {
  const id = S.id, este = ++turno;
  $('gm-formas').innerHTML = MAPAS[id].formas.map((x, i) => `<button type="button" data-f="${i}"><canvas width="240" height="240"></canvas><span>${x[1]}</span></button>`).join('');
  const l = [...$('gm-formas').querySelectorAll('canvas')];
  const sigue = i => {
    if (este != turno || i == l.length) return;
    const m = arma(id, i, casillas(id, i)[0], 1);
    if (m) dibuja(l[i], id, m);
    setTimeout(sigue, 30, i + 1);
  };
  setTimeout(sigue, 60, 0);
}
function reino(id) { S.id = id; S.f = Math.random() * MAPAS[id].formas.length | 0; formas(); generar({ c: uno(casillas(id, S.f)) }); }

const cual = e => { const b = e.target.closest('button'); return b && !b.disabled ? b.dataset : null; };
$('gm-reinos').innerHTML = IDS.map(i => `<button type="button" data-i="${i}">${MAPAS[i].nombre}</button>`).join('');
$('gm-casillas').innerHTML = [...Array(9).keys()].map(c => `<button type="button" data-c="${c}" aria-label="Tu base ${DCAS[c]}">${c + 1}</button>`).join('');

function empezar() {
  $('gm-reinos').onclick = e => { const d = cual(e); if (d) reino(d.i); };
  $('gm-formas').onclick = e => { const d = cual(e); if (d) generar({ f: +d.f }); };
  $('gm-casillas').onclick = e => { const d = cual(e); if (d) generar({ c: +d.c }); };
  $('gm-variante').onclick = () => generar();
  $('gm-azar').onclick = () => {   // otra forma y otra casilla del mismo reino
    const f = uno([...MAPAS[S.id].formas.keys()].filter(x => x != S.f));
    generar({ f, c: uno(casillas(S.id, f)) });
  };
  formas(); generar();
  $('mapas').classList.add('lista');
  let ancho = $('gm-mapa').clientWidth;
  const ro = new ResizeObserver(() => { const w = $('gm-mapa').clientWidth; if (w != ancho) { ancho = w; dibujar(); } });
  ro.observe($('gm-mapa').parentElement);
}
// Nada se descarga hasta que la sección está por verse
const io = new IntersectionObserver(l => {
  if (!l.some(x => x.isIntersecting)) return;
  io.disconnect();
  Promise.all([
    fetch('mapas/valle.json').then(r => { if (!r.ok) throw r.status; return r.json(); }),
    new Promise((ok, no) => { hoja.onload = ok; hoja.onerror = no; hoja.src = 'mapas/modelos.webp'; }),
    document.fonts ? document.fonts.load('700 16px "Alegreya Sans"').catch(() => 0) : 0,
  ]).then(([d]) => { juego = d; empezar(); }).catch(() => { $('gm-texto').textContent = 'No se pudieron cargar los mapas. Recarga la página.'; });
}, { rootMargin: '900px' });
io.observe($('mapas'));
}
