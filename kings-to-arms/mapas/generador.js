// Generador de mapas de la página. Dibuja con mapas.js (copiado del visor de mapas del juego).
// valle.json y otros.json traen mapas exportados del juego: f = forma, c = casilla de la base, n = semilla.
{
const $ = i => document.getElementById(i);
const IDS = Object.keys(MAPAS);
const S = { id: 'valle', f: 0, c: 0, n: 1 };
let juego = [], turno = 0;

const hay = (id, f, c) => juego.filter(d => d.f == MAPAS[id].formas[f][0] && d.c == c);
const cabe = (id, f, c) => hay(id, f, c).length > 0;
const casillas = (id, f) => [...Array(9).keys()].filter(c => cabe(id, f, c));
const uno = l => l[Math.random() * l.length | 0];
const arma = (id, f, c, n) => delJuego(hay(id, f, c)[n - 1], MAPAS[id]);

let actual = null;
function dibujar() {
  const cv = $('gm-mapa'), dpr = Math.min(2, devicePixelRatio || 1), T = Math.round(cv.clientWidth * dpr);
  if (!T || !actual) return;
  if (cv.width != T) cv.width = cv.height = T;
  dibuja(cv, S.id, actual, { nombres: true, dpr });
}
// Arma el mapa pedido. Si repite forma y casilla, muestra otra variante.
function generar(o = {}) {
  Object.assign(S, o);
  if (!cabe(S.id, S.f, S.c)) S.c = uno(casillas(S.id, S.f));
  const clave = [S.id, S.f, S.c].join(), n = [...hay(S.id, S.f, S.c).keys()].map(i => i + 1);
  S.n = uno(n.length > 1 && actual?.clave == clave ? n.filter(i => i != S.n) : n);
  actual = arma(S.id, S.f, S.c, S.n); actual.clave = clave;
  textos(); dibujar();
}
function textos() {
  const M = MAPAS[S.id], fo = M.formas[S.f];
  $('gm-reinos').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.i == S.id));
  $('gm-formas').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f == S.f));
  $('gm-casillas').querySelectorAll('button').forEach((b, c) => { b.setAttribute('aria-pressed', c == S.c); b.disabled = !cabe(S.id, S.f, c); });
  $('gm-nombre').textContent = `${M.nombre}: ${fo[1]}`;
  $('gm-texto').textContent = fo[2];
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
    dibuja(l[i], id, arma(id, i, casillas(id, i)[0], 1));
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
    ...['valle', 'otros'].map(n => fetch(`mapas/${n}.json?v=3`).then(r => { if (!r.ok) throw r.status; return r.json(); })),
    new Promise((ok, no) => { hoja.onload = ok; hoja.onerror = no; hoja.src = 'mapas/modelos.webp?v=3'; }),
    document.fonts ? document.fonts.load('700 16px "Alegreya Sans"').catch(() => 0) : 0,
  ]).then(([v, o]) => { juego = v.concat(o); empezar(); }).catch(() => { $('gm-texto').textContent = 'No se pudieron cargar los mapas. Recarga la página.'; });
}, { rootMargin: '900px' });
io.observe($('mapas'));
}
