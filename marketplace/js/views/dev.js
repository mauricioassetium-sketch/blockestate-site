/**
 * The developer's portal.
 *
 * The organisation's own place of work: what it has, what it publishes, what has been verified, what
 * it has sold, what it collects and who sells for it. It is the same product as the buyer's side, so
 * it is the same interface, the same marks, the same figures in tabular type, the same doors.
 *
 * The menu carries the work and not only the reading: putting a property up (unit → listing → media
 * → review), the verification of each asset, the agency, the brokers it designates, and the money.
 * Every desk shows what the platform can do today, and says so plainly when something is not built:
 * no screen here pretends to be a feature.
 *
 * Three boundaries are visible in what this portal shows, and they are deliberate:
 *  · **the organisation sees its own book**, never another's (the API scopes it and answers 404);
 *  · **it sees its share of the money**, never the buyer's or anybody else's split;
 *  · **nothing of the buyer's identity check** appears here: that belongs to the buyer and to LNRE.
 *
 * The figures come from the API; this file only decides where each one goes.
 */
import { api } from '../api.js';
import { store } from '../store.js';
import { ACTIVOS_CAMBIO, equivalencia, filsDe, fijarTasa, tasa, tasaTexto } from '../cambio.js';
import { AMENIDADES } from '../config.js';
import { date, empty, esc, ico, loading, money, selloVerysset, tipoLabel } from '../ui.js';
import { COLORES, barrasDeCategorias, donaDeEstados, lineaDeMeses } from './graficas.js';

const view = () => document.getElementById('view');

/** The states of a listing, in the words the developer uses. */
const ANUNCIO = {
  draft: 'Draft', submitted: 'Submitted', in_review: 'Under review', approved: 'Published',
  suspended: 'Suspended', returned: 'Returned', rejected: 'Rejected', archived: 'Archived',
};
const DISPONIBILIDAD = { available: 'Available', held: 'On hold', sold: 'Sold' };
const VENTA = {
  draft: 'Draft', held: 'Reserved', kyc_pending: 'Identity check', kyc_approved: 'Identity checked',
  quote_issued: 'Quote issued', deposit_pending: 'Signal pending', deposit_detected: 'Signal detected',
  deposit_confirmed: 'Signal confirmed', payment_pending: 'Balance pending', detected: 'Balance detected',
  confirmed: 'Balance confirmed', compliance_hold: 'Compliance hold', manual_review: 'Manual review',
  aed_settlement_pending: 'Settlement in dirhams', settled: 'Settled',
  business_completion_approved: 'Completion signed', expired: 'Expired', cancelled: 'Cancelled',
  failed: 'Failed', refund_pending: 'Refund pending', refunded: 'Refunded',
};
/** The channels a referral code can open, in the words of the model. */
const CANAL = { broker: 'Broker', influencer: 'Creator', desarrollador: 'Own sales', directo: 'Direct' };
/** The state of the build of a unit, as the catalogue names it. */
const OBRA = { ready: 'Ready', off_plan: 'Off plan' };

/**
 * How the collection of a sale is named on screen. The value that comes from the API is translated
 * here and is never printed raw: a word in another language in the middle of an English screen is a
 * slip, and an untranslated value has to be seen, not quietly hidden behind a guess.
 */
const COBRO = {
  pending: 'Pending the bank', pendiente: 'Pending the bank', en_curso: 'In progress',
  settled: 'Settled', failed: 'Failed', refunded: 'Returned', on_hold: 'On hold',
};

/** Traduce un valor por su tabla; lo que no esté en la tabla, se enseña en palabras. */
function enIngles(valor, tabla, siNada) {
  if (valor === null || valor === undefined || valor === '') return siNada;
  const puesto = tabla[valor];
  if (puesto) return puesto;
  return String(valor).replace(/[_-]+/g, ' ').replace(/^./, (c) => c.toUpperCase());
}

/**
 * The sections of putting a property up. Each one is a panel of the same form, and the menu above
 * them is the door: a big form read from top to bottom is a wall, and a wall is what makes a seller
 * leave half the information out.
 */
const SECCIONES_ALTA = [
  ['unidad', 'The unit', 'casa'],
  ['listing', 'The listing', 'etiqueta'],
  ['fotos', 'Photographs', 'foto'],
  ['video', 'Video', 'video'],
  ['tour', '3D tour', 'pano'],
  ['planos', 'Plans', 'plano'],
  ['extras', 'Amenities', 'sofa'],
  ['mapa', 'Location', 'pin'],
  ['papeles', 'The papers · Verysset', 'permiso'],
  ['revision', 'Review', 'avance'],
];

/** The steps a sale walks, for the trail of the detail screen. */
const PASOS = ['held', 'kyc_pending', 'kyc_approved', 'quote_issued', 'deposit_confirmed',
  'payment_pending', 'confirmed', 'aed_settlement_pending', 'settled', 'business_completion_approved'];

/**
 * The menu, grouped as the work is grouped: what the organisation has, what it publishes, the money,
 * the people who sell for it, and itself. Each line says what it holds.
 */
const GRUPOS = [
  ['Portfolio', [
    ['#/dev', 'Overview', 'pulso'],
    ['#/dev/properties', 'Properties', 'casa'],
    ['#/dev/projects', 'Projects', 'edificio'],
  ]],
  ['Publishing', [
    ['#/dev/listings', 'Listings', 'etiqueta'],
    ['#/dev/verification', 'Verification', 'permiso'],
  ]],
  ['Money', [
    ['#/dev/sales', 'Sales', 'trato'],
    ['#/dev/collections', 'Collections', 'banco'],
    // Buying in crypto: its own file per purchase, because the money moves outside the platform.
    ['#/dev/purchases', 'Crypto purchases', 'moneda'],
  ]],
  // Who sells for you is the developer's to watch: the panel of agencies and what each channel costs
  // him. The brokers are the agency's to designate, in its own portal, so #/dev/brokers answers with a
  // gate instead of a desk. «The agency» is no door of its own either: the deal is a row in the panel.
  ['Who sells for you', [
    ['#/dev/agencies', 'Agencies', 'sello'],
    ['#/dev/channels', 'Channels', 'moneda'],
  ]],
  ['The organisation', [
    ['#/dev/org', 'Profile and approval', 'sello'],
  ]],
];

/** A figure of a first look: the number in bold, the word underneath. Same shape as the unit sheet. */
const destacado = (valor, etiqueta, chico = false, debajo = '') => `
  <div class="dest"><b${chico ? ' class="chico"' : ''}>${esc(valor)}</b>
    ${debajo ? `<span class="dest-usd">${esc(debajo)}</span>` : ''}
    <span class="dest-lab">${esc(etiqueta)}</span></div>`;

const dato = (k, v, mono = false) => (v === null || v === undefined || v === '')
  ? '' : `<dt>${esc(k)}</dt><dd${mono ? ' class="dev-mono"' : ''}>${esc(v)}</dd>`;

/**
 * The same row as `dato`, for a value that carries markup: a chip, a link, a number in its own type.
 * `dato` escapes because a raw row must never become HTML; here the caller builds the markup and is
 * the one that escapes what goes inside.
 */
const datoHtml = (k, html) => (html ? `<dt>${esc(k)}</dt><dd>${html}</dd>` : '');

const etiqueta = (texto, tono = '') => `<span class="tag${tono ? ` ${tono}` : ''}">${esc(texto)}</span>`;

/** The tag of a state: green when it is finished or published, coin when a person must look at it. */
const tagEstado = (estado, tabla, verde = [], moneda = []) => etiqueta(
  tabla[estado] ?? estado,
  verde.includes(estado) ? 'green' : (moneda.includes(estado) ? 'coin' : ''),
);

/** AED with two decimals, out of the fils the platform stores. */

/* ---------------------------------------------------------------- los datos, una vez */

let DATOS = null;

/**
 * Everything the portal shows, fetched once per visit. Walking between the desks of the menu does not
 * ask the API again: the book is the same in all of them, and re-asking would only make the desks
 * feel slow.
 */
export async function cargar() {
  if (DATOS) return DATOS;
  const [yo, unidades, ventas, proyectos, avisos, codigos, marketing, verysset] = await Promise.all([
    api.devMe(), api.devUnits(), api.devSales(), api.devProjects(),
    // The `dev` flag only tells the offline capture of the preview apart from the buyer's inbox:
    // the live API ignores a parameter it does not know.
    api.notifications({ limite: 20, dev: 1 }).catch(() => ({ notificaciones: [] })),
    // The codes of the brokers and creators. Reading them is not on the developer's role in this
    // release: the answer is kept apart from an empty list, because «you may not» and «there are
    // none» are two different things and a desk that confuses them lies.
    api.devReferrals()
      .then((r) => ({ ...r, permitido: true }))
      .catch((e) => ({ codigos: [], permitido: false, motivo: e?.message ?? '' })),
    // La cuenta de marketing: cuánto queda, cuántos leads y a qué precio salió cada venta.
    api.devMarketing().catch(() => null),
    // Verysset: el dispositivo, la visita y lo que cuesta cada verificación. Si el desk no puede
    // leerlo, la pantalla de verificación enseña el sello del listing y dice que la tarifa no llegó.
    api.devVerysset().catch(() => null),
  ]);
  DATOS = { yo, unidades, ventas, proyectos, avisos, codigos, marketing, verysset };
  return DATOS;
}

/** The count of each desk, for the menu. */
function cuentas(d) {
  const u = d.unidades.unidades ?? [];
  const v = d.ventas.ventas ?? [];
  return {
    '#/dev/properties': u.length,
    '#/dev/projects': (d.proyectos.proyectos ?? []).length,
    '#/dev/listings': u.filter((x) => x.anuncio).length,
    '#/dev/verification': u.filter((x) => x.anuncio?.badge_alcance).length,
    '#/dev/sales': v.length,
  };
}

/** El título de una pantalla sale del mismo listado que arma el menú, para que no haya dos verdades. */
function tituloDe(activo) {
  for (const [, lineas] of GRUPOS) {
    const hallada = lineas.find(([href]) => href === activo);
    if (hallada) return hallada[1];
  }
  if (activo === '#/dev/properties/nueva') return 'Put a property up';
  return 'Developer portal';
}

/**
 * The shell: a bar with the organisation and the action that matters, the menu on the left with its
 * groups, and the desk of the day on the right. Every screen has a title, and the title comes from
 * the same list as the menu.
 */
export function cascaron(d, activo, cuerpo, acciones = '', titulo = '') {
  const { yo } = d;
  const cuenta = cuentas(d);
  const aprobada = yo.estado === 'approved' && yo.activo;
  return `
    <div class="lab"><span>Developer portal</span><span class="dash"></span></div>
    <div class="dev-bar">
      <div class="dev-bar-org">
        <span class="dev-marca">${ico('edificio', 16)}</span>
        <span class="dev-bar-txt">
          <b>${esc(yo.nombre)}</b>
          <small>${etiqueta(yo.estado === 'approved' ? 'Approved' : yo.estado, aprobada ? 'green' : '')}
            ${yo.licencia_comercial ? `<i>${esc(yo.licencia_comercial)}</i>` : ''}</small>
        </span>
      </div>
      <div class="dev-bar-acciones">${acciones}</div>
    </div>

    <div class="dev-shell">
      <nav class="dev-nav" aria-label="Portal">
        ${GRUPOS.map(([titulo, lineas]) => `
          <div class="dev-nav-grupo">
            <span class="dev-nav-lab">${esc(titulo)}</span>
            ${lineas.map(([href, texto, icono]) => `
              <a href="${href}" class="${href === activo ? 'on' : ''}"${href === activo
                ? ' aria-current="page"' : ''}>${ico(icono, 15)}<span>${esc(texto)}</span>${
                cuenta[href] !== undefined ? `<i class="n">${cuenta[href]}</i>` : ''}</a>`).join('')}
          </div>`).join('')}
        <div class="dev-nav-grupo">
          <a href="#/search">${ico('mapa', 15)}<span>Marketplace</span></a>
        </div>
      </nav>
      <div class="dev-main">
        <h1 class="dev-titulo">${esc(titulo || tituloDe(activo))}</h1>
        ${cuerpo}
      </div>
    </div>`;
}

/** The two notes that must never be missing: the gate, and whose book this is in a preview. */
function avisosDeCabecera(yo) {
  const puerta = (yo.estado !== 'approved' || !yo.activo) ? `
    <div class="msg err">This organisation is <b>${esc(yo.estado)}</b>${
      yo.activo ? '' : ' and switched off'}. Nothing can be published until LNRE's review approves
      it: the decision is made by hand, and it is not taken here.${
      yo.motivo_revision ? ` Reason given: ${esc(yo.motivo_revision)}.` : ''}</div>` : '';
  const notaDemo = (store.rol() ?? '').startsWith('developer') ? '' : `
    <div class="note">Preview: this is the book of a sandbox organisation,
      captured from the platform. The desks that write, putting a property up, submitting a listing,
      designating a broker, need the live platform and say so when you try them.</div>`;
  return puerta + notaDemo;
}

/** Every desk opens the same way: the data once, the gate if there is no account, the shell. */
async function conDatos(activo, cuerpo, acciones = '', titulo = '') {
  view().innerHTML = `
    <div class="lab"><span>Developer portal</span><span class="dash"></span></div>
    <div class="dev-carga">${loading(3)}</div>`;
  let d;
  try {
    d = await cargar();
  } catch (err) {
    view().innerHTML = `
      <div class="lab"><span>Developer portal</span><span class="dash"></span></div>
      ${empty('A developer account is needed',
        'This portal belongs to an organisation that has been through LNRE\'s review. Sign in with a '
        + 'developer account to see its book.',
        '<p><a class="btn green" href="#/login">Sign in</a></p>')}`;
    void err;
    return null;
  }
  view().innerHTML = cascaron(d, activo, cuerpo(d), acciones, titulo);
  pintarGraficas(d);
  return d;
}

/* ---------------------------------------------------------------- herramientas y tablas */

/**
 * The toolbar of a desk: a search box, a row of chips for the state, a sort, an export and the action
 * of the desk. The same tool everywhere, so it is learnt once.
 */
function barraHerramientas({ sitio, estados = [], orden = [['nombre', 'A–Z']], accion = '', exportar = true }) {
  return `
    <div class="dev-tools">
      <label class="dev-find">${ico('lupa', 15)}
        <input type="search" data-dev="buscar" placeholder="${esc(sitio)}" aria-label="${esc(sitio)}">
      </label>
      ${estados.length ? `<div class="dev-chips" role="group" aria-label="State">
        <button class="chip-f" type="button" data-dev="estado" data-val="" aria-pressed="true">All</button>
        ${estados.map(([valor, texto]) => `<button class="chip-f" type="button" data-dev="estado"
          data-val="${esc(valor)}" aria-pressed="false">${esc(texto)}</button>`).join('')}
      </div>` : ''}
      ${orden.length ? `<label class="dev-orden">
        <select data-dev="orden" aria-label="Sort">
          ${orden.map(([valor, texto], i) => `<option value="${esc(valor)}"${i === 0 ? ' selected' : ''}>${esc(texto)}</option>`).join('')}
        </select>
      </label>` : ''}
      ${exportar ? `<button class="btn ghost" type="button" data-dev="exportar">${ico('descarga', 15)} Export CSV</button>` : ''}
      ${accion}
      <span class="dev-cuenta" data-dev="cuenta"></span>
    </div>`;
}

/**
 * Wires one desk's toolbar over a list. The filter, the sort and the export always describe exactly
 * what is on the screen.
 */
function herramientas(raiz, { datos, texto, orden = [['nombre', 'A–Z']], estado = () => '', pintar, csv }) {
  let q = '';
  let filtro = '';
  let criterio = orden[0][0];
  const visibles = () => {
    const busca = q.trim().toLowerCase();
    const filas = datos.filter((d) => {
      if (filtro && estado(d) !== filtro) return false;
      return !busca || texto(d).toLowerCase().includes(busca);
    });
    return filas.sort((a, b) => {
      const n = (x) => Number(x.precio_num ?? 0);
      if (criterio === 'precio_asc') return n(a) - n(b);
      if (criterio === 'precio_desc') return n(b) - n(a);
      if (criterio === 'estado') return String(estado(a)).localeCompare(String(estado(b)));
      return texto(a).localeCompare(texto(b));
    });
  };
  const pinta = () => {
    const filas = visibles();
    pintar(filas);
    const cuenta = raiz.querySelector('[data-dev="cuenta"]');
    if (cuenta) cuenta.textContent = `${filas.length} of ${datos.length}`;
  };
  raiz.addEventListener('input', (e) => {
    if (e.target.dataset?.dev === 'buscar') { q = e.target.value; pinta(); }
  });
  raiz.addEventListener('change', (e) => {
    if (e.target.dataset?.dev === 'orden') { criterio = e.target.value; pinta(); }
  });
  raiz.addEventListener('click', (e) => {
    const chip = e.target.closest?.('[data-dev="estado"]');
    if (chip) {
      filtro = chip.dataset.val;
      raiz.querySelectorAll('[data-dev="estado"]').forEach((o) => {
        const on = o === chip;
        o.classList.toggle('on', on);
        o.setAttribute('aria-pressed', String(on));
      });
      pinta();
      return;
    }
    if (e.target.closest?.('[data-dev="exportar"]') && csv) descargar(csv(visibles()));
  });
  pinta();
}

/** The export writes what is on the screen, in the browser: no request, no server, no surprise. */
function descargar(filas) {
  if (!filas.length) return;
  const csv = filas.map((f) => f.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `blockestate-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** A table that says what each column is, and what it holds. */
function tabla(columnas, filas) {
  return `
    <div class="dev-tabla-caja">
      <table class="dev-tabla">
        <thead><tr>${columnas.map(([texto, clase]) => `<th${clase ? ` class="${clase}"` : ''}>${esc(texto)}</th>`).join('')}<th></th></tr></thead>
        <tbody>${filas}</tbody>
      </table>
    </div>`;
}

/** The answer of a form that writes: the same two lines in every desk. */
function respuestaForm(id, ok) {
  return `
    <p class="msg err" id="${id}-error" hidden></p>
    <p class="msg ok" id="${id}-ok" hidden>${ok ?? ''}</p>`;
}

/** Puts the answer of a write into the two lines above. */
function diRespuesta(id, exito, texto) {
  const err = view().querySelector(`#${id}-error`);
  const ok = view().querySelector(`#${id}-ok`);
  if (err) err.hidden = true;
  if (ok) ok.hidden = true;
  if (exito && ok) { ok.hidden = false; ok.innerHTML = texto; }
  if (!exito && err) {
    err.hidden = false;
    err.textContent = texto?.codigo === 'solo_plataforma_viva'
      ? 'This needs the live platform: in this preview nothing is written.'
      : `It did not go through: ${texto?.message ?? texto}`;
  }
}

/* ---------------------------------------------------------------- Overview */

export async function viewDeveloper() {
  await conDatos('#/dev', (x) => `
    ${avisosDeCabecera(x.yo)}
    ${cuerpoResumen(x)}`,
  `<a class="btn green" href="#/dev/properties/nueva">${ico('casa', 15)} Put a property up</a>`);
}

/** El libro repartido por estado: publicado, en revisión, devuelto, retenido, vendido y sin anuncio. */
function estadosDelLibro(r) {
  return [
    ['Published', r.publicadas ?? 0, COLORES.publicado],
    ['In review', (r.en_revision ?? 0) + (r.enviadas ?? 0), COLORES.revision],
    ['Returned', r.devueltas ?? 0, '#b3261e'],
    ['On hold', r.reservadas ?? 0, COLORES.reservado],
    ['Sold', r.vendidas ?? 0, COLORES.vendido],
    ['Without listing', r.sin_anuncio ?? 0, COLORES.sinAnuncio],
  ];
}

/** Cuántas unidades tiene cada proyecto, que es la primera pregunta de cualquier libro. */
function porProyecto(unidades) {
  const cuenta = new Map();
  for (const u of unidades) {
    const nombre = u.proyecto?.nombre ?? u.proyecto ?? 'No project';
    cuenta.set(nombre, (cuenta.get(nombre) ?? 0) + 1);
  }
  return [...cuenta.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([nombre, n], i) => [nombre, n, COLORES.serie[i % COLORES.serie.length]]);
}

/** El color de cada estado de anuncio. La etiqueta no se repite: sale del ANUNCIO de arriba. */
const COLOR_ANUNCIO = {
  draft: COLORES.sinAnuncio, submitted: COLORES.revision, in_review: COLORES.revision,
  approved: COLORES.publicado, returned: '#b3261e', rejected: '#b3261e',
  suspended: COLORES.vendido, archived: COLORES.vendido, sin_anuncio: COLORES.sinAnuncio,
};

function porAnuncio(unidades) {
  const cuenta = new Map();
  for (const u of unidades) {
    const k = u.anuncio?.estado ?? 'sin_anuncio';
    cuenta.set(k, (cuenta.get(k) ?? 0) + 1);
  }
  return [...cuenta.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([k, n]) => [k === 'sin_anuncio' ? 'Without listing' : (ANUNCIO[k] ?? k), n,
      COLOR_ANUNCIO[k] ?? COLORES.sinAnuncio]);
}

/** Cuánto entró por cada canal: lo que se le debe a un bróker, a un creador o a nadie. */
function porCanal(ventas, conDinero = false) {
  const cuenta = new Map();
  for (const v of ventas) {
    const canal = v.cobro?.canal ?? 'directo';
    const cuanto = conDinero ? filsDe(v) : 1;
    cuenta.set(canal, (cuenta.get(canal) ?? 0) + cuanto);
  }
  return [...cuenta.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([canal, n], i) => [CANAL[canal] ?? canal, n, COLORES.serie[i % COLORES.serie.length]]);
}

/** La leyenda de una gráfica, sacada de los MISMOS datos que la pintan. */
function leyendaDe(partes) {
  return `<ul class="dev-leyenda">
    ${partes.filter(([, n]) => n > 0).map(([nombre, , color]) =>
      `<li><i style="background:${color}"></i>${esc(nombre)}</li>`).join('')}
  </ul>`;
}

/** Una tarjeta con su gráfica dentro. Todas las pantallas usan la misma. */
function tarjetaGrafica({ titulo, icono, id, alto = 190, nota = '', leyenda = '' }) {
  return `
    <section class="mod">
      <header>${ico(icono, 15)}<h4>${esc(titulo)}</h4></header>
      <div class="dev-grafica">
        <canvas id="${id}" height="${alto}" aria-label="${esc(titulo)}"></canvas>
        ${nota ? `<p class="dev-grafica-nota">${nota}</p>` : ''}
        ${leyenda}
      </div>
    </section>`;
}

/** Las ventas de los últimos doce meses. Un mes sin nada se dibuja en cero, no se salta. */
function serieDeMeses(ventas) {
  const hoy = new Date();
  const meses = [];
  for (let i = 11; i >= 0; i -= 1) {
    const f = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
    meses.push({ clave: `${f.getFullYear()}-${f.getMonth()}`,
      etiqueta: f.toLocaleDateString('en-GB', { month: 'short' }), total: 0 });
  }
  const sitio = new Map(meses.map((m, i) => [m.clave, i]));
  for (const v of ventas ?? []) {
    if (!v.creada_en) continue;
    const f = new Date(v.creada_en);
    const k = `${f.getFullYear()}-${f.getMonth()}`;
    if (sitio.has(k)) meses[sitio.get(k)].total += Number(String(v.precio_aed ?? '').replace(/[^0-9.]/g, '')) || 0;
  }
  return meses;
}

/** '2026-11' → 'Nov', the label the month charts carry. */
function mesCorto(periodo) {
  const f = new Date(`${periodo}-01T00:00:00Z`);
  return Number.isNaN(f.getTime()) ? String(periodo) : f.toLocaleString('en', { month: 'short', timeZone: 'UTC' });
}

/**
 * Pinta TODAS las gráficas de la pantalla que se acaba de armar, cada una con los datos que ya están
 * cargados. Un solo sitio, para que añadir una gráfica a una pantalla sea pedirla en el marcado y
 * declararla aquí, y no enganchar un manejador distinto en cada vista.
 */
function pintarGraficas(d) {
  const corto = (n) => (n >= 1000000 ? `${(n / 1000000).toFixed(1)}M`
    : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));
  const num = (v) => Number(String(v ?? '').replace(/[^0-9.]/g, '')) || 0;
  const unidades = d.unidades?.unidades ?? [];
  const r = d.unidades?.resumen ?? {};
  const ventas = d.ventas?.ventas ?? [];
  const res = d.ventas?.resumen ?? {};

  const recetas = {
    'dev-grafica-ventas': (c) => lineaDeMeses(c, serieDeMeses(ventas).map((m) => [m.etiqueta, m.total]),
      { formato: corto }),
    'dev-grafica-libro': (c) => donaDeEstados(c, estadosDelLibro(r)),
    'dev-grafica-unidades': (c) => donaDeEstados(c, estadosDelLibro(r)),
    'dev-grafica-proyectos': (c) => barrasDeCategorias(c, porProyecto(unidades), { formato: (n) => String(n) }),
    'dev-grafica-anuncios': (c) => donaDeEstados(c, porAnuncio(unidades)),
    // The devices Verysset has installed, month by month, and where the book stands against the seal.
    // The installed base: each month adds to the one before, so the line only goes up and a flat
    // month reads as «nothing new», not as «the base fell to zero».
    'dev-grafica-iot': (c) => {
      let base = 0;
      return lineaDeMeses(c, (d.verysset?.serie ?? []).map((m) => {
        base += Number(m.instalados ?? 0);
        return [mesCorto(m.periodo), base];
      }), { formato: (n) => String(n) });
    },
    'dev-grafica-cobertura': (c) => donaDeEstados(c, [
      ['Sealed', d.verysset?.resumen?.verificadas ?? 0, COLORES.publicado],
      ['In progress', d.verysset?.resumen?.en_curso ?? 0, COLORES.revision],
      ['Waiting', d.verysset?.resumen?.pendientes ?? 0, COLORES.sinAnuncio],
    ], { etiqueta: 'UNITS' }),
    'dev-grafica-verificacion': (c) => donaDeEstados(c, [
      ['With evidence', unidades.filter((u) => u.anuncio?.badge_alcance).length, COLORES.publicado],
      ['Without evidence', unidades.filter((u) => !u.anuncio?.badge_alcance).length, COLORES.sinAnuncio],
    ]),
    // La dona del dinero no lleva unidades: lleva dirhams, y lo dice en el centro.
    'dev-grafica-cobros': (c) => donaDeEstados(c, [
      ['In your account', num(res.cobrado_aed), COLORES.publicado],
      ['Awaiting the bank', Math.max(0, num(res.importe_aed) - num(res.cobrado_aed)), COLORES.revision],
    ], { etiqueta: 'DIRHAMS', formato: (n) => `AED ${corto(n)}` }),
    'dev-grafica-bancos': (c) => barrasDeCategorias(c, porBanco(ventas), { formato: (n) => money(n) }),
    'dev-grafica-canales': (c) => barrasDeCategorias(c, porCanal(ventas, true), { formato: (n) => money(n) }),
  };

  Object.entries(recetas).forEach(([id, pinta]) => {
    const lienzo = view().querySelector(`#${id}`);
    if (lienzo) pinta(lienzo);
  });
}

/** Lo que ha entrado por cada banco, que es la pregunta de la pantalla de cobros. */
function porBanco(ventas) {
  const cuenta = new Map();
  for (const v of ventas) {
    if (!v.cobro?.aed_liquidado) continue;
    const banco = v.cobro?.banco ?? 'Bank not stated';
    cuenta.set(banco, (cuenta.get(banco) ?? 0) + Number(v.cobro.aed_liquidado_fils ?? 0));
  }
  return [...cuenta.entries()].sort((a, b) => b[1] - a[1])
    .map(([banco, n], i) => [banco, n, COLORES.serie[i % COLORES.serie.length]]);
}

function cuerpoResumen({ unidades, ventas, proyectos, avisos, marketing }) {
  const r = unidades.resumen ?? {};
  const resumen = ventas.resumen ?? {};
  const suyas = unidades.unidades ?? [];
  const max = Math.max(1, ...(proyectos.proyectos ?? []).map(
    (p) => suyas.filter((u) => u.proyecto.id === p.id).length));

  const barras = (proyectos.proyectos ?? []).map((p) => {
    const dentro = suyas.filter((u) => u.proyecto.id === p.id);
    const publicadas = dentro.filter((u) => u.anuncio?.estado === 'approved').length;
    const valor = dentro.reduce((s, u) => s + filsDe(u), 0);
    return `
      <a class="dev-barra" href="#/dev/projects">
        <b>${esc(p.nombre)}</b><i class="n">${dentro.length}</i>
        <span class="pista"><span class="relleno" style="width:${Math.round((dentro.length / max) * 100)}%"></span></span>
        <small>${esc(p.ciudad ?? '')} · ${publicadas} published · ${esc(money(valor))}</small>
      </a>`;
  }).join('');

  const ultimas = (ventas.ventas ?? []).slice(0, 5);
  const filas = ultimas.length ? ultimas.map((v) => `
    <tr data-ir="#/dev/sale/${esc(v.intencion_id)}">
      <td><b>${esc(tipoLabel(v.unidad?.tipo))}</b>
        <small>${esc(v.proyecto ?? '')}${v.creada_en ? ` · reserved ${esc(date(v.creada_en))}` : ''}</small></td>
      <td>${tagEstado(v.estado, VENTA, ['business_completion_approved'], ['manual_review', 'compliance_hold'])}</td>
      <td class="num">${esc(v.precio_aed)}</td>
      <td class="abrir">${ico('derecha', 15)}</td>
    </tr>`).join('') : '<tr><td colspan="4" class="note">No sale yet. A reserved unit appears here the moment it is held.</td></tr>';

  return `
    <section class="mod destacados">
      ${destacado(r.unidades ?? 0, 'Units')}
      ${destacado(r.publicadas ?? 0, 'Published')}
      ${destacado((r.en_revision ?? 0) + (r.enviadas ?? 0), 'In review')}
      ${destacado(r.sin_anuncio ?? 0, 'Without listing')}
      ${destacado(r.reservadas ?? 0, 'On hold')}
      ${destacado(r.vendidas ?? 0, 'Sold')}
      ${destacado(r.inventario_aed ?? money(0), 'Book value', true)}
      ${destacado(r.publicado_aed ?? money(0), 'Published value', true)}
    </section>

    <div class="dev-dos">
      ${tarjetaGrafica({ titulo: 'Sales, last twelve months', icono: 'avance', id: 'dev-grafica-ventas',
        nota: 'Contract prices of what was reserved each month, in dirhams. A month with nothing stays'
          + ' on the line at zero, it is not skipped.' })}
      ${tarjetaGrafica({ titulo: 'The book, by state', icono: 'casa', id: 'dev-grafica-libro',
        leyenda: leyendaDe(estadosDelLibro(r)) })}
    </div>

    <div class="dev-dos dev-dos-c">
      <section class="mod">
        <header>${ico('trato', 15)}<h4>Sales</h4>
          <a href="#/dev/sales">See all →</a></header>
        <p class="note">Your share appears once the dirhams have reached your account:
          <b>${esc(resumen.cobrado_aed ?? money(0))}</b> collected of
          <b>${esc(resumen.importe_aed ?? money(0))}</b> sold.</p>
        ${tabla([['Unit', ''], ['State', ''], ['Contract price', 'num']], filas)}
      </section>
      ${marketing?.cuenta ? `
      <section class="mod">
        <header>${ico('campana', 15)}<h4>Marketing · lead account</h4></header>
        <p class="note">You pay for the leads that LNRE approves, never for the ones that are rejected:
          <b>${esc(money(marketing.cuenta.saldo_fils ?? 0))}</b> left.</p>
        <div class="mod-cifras">
          <div><b>${esc(String(marketing.cuenta.aprobados ?? 0))}</b><span>leads approved</span></div>
          <div><b>${esc(money(marketing.cuenta.gastado_fils ?? 0))}</b><span>spent on leads</span></div>
          <div><b>${esc(marketing.cuenta.aprobados ? money(Math.round(Number(marketing.cuenta.gastado_fils) / marketing.cuenta.aprobados)) : '—')}</b><span>per lead</span></div>
        </div>
      </section>` : ''}
    </div>

    <div class="dev-dos">
      <section class="mod">
        <header>${ico('edificio', 15)}<h4>Where the book is</h4></header>
        <p class="dev-barras-nota">Units per project, measured against the biggest one.</p>
        <div class="dev-barras">${barras || '<p class="note">No project yet.</p>'}</div>
      </section>

      ${(avisos.notificaciones ?? []).length ? `
        <section class="mod">
          <header>${ico('campana', 15)}<h4>Notices</h4></header>
          <div class="list">
            ${(avisos.notificaciones ?? []).slice(0, 4).map((n) => `
              <div class="item">
                <b>${esc(n.titulo)}</b>
                <span class="muted">${esc(n.cuerpo)}</span>
                ${n.creada_en ? `<span class="when">${esc(date(n.creada_en))}</span>` : ''}
              </div>`).join('')}
          </div>
        </section>` : ''}
    </div>`;
}

/* ---------------------------------------------------------------- Properties */

/**
 * Dónde está la unidad: ponerla o corregirla.
 *
 * La regla es que sin ubicación el anuncio no llega a revisión, así que tiene que haber una puerta
 * para ponerla desde el portal — y para arreglar un número mal tecleado. La unidad es la del
 * desarrollador; la API lo comprueba igual.
 */
async function ubicarUnidad(unidadId, boton) {
  const previo = (DATOS?.unidades?.unidades ?? []).find((u) => u.unidad_id === unidadId) ?? {};
  const dlg = document.createElement('dialog');
  dlg.innerHTML = `
    <h3>Where is this unit?</h3>
    <p class="note">Two numbers put it on the buyer's map. Without them the listing cannot be sent to
      review: an offer that is on the list and missing from the map is a hole nobody sees.</p>
    <div class="dev-form-2">
      <label>Latitude <input id="ubi-la" inputmode="decimal" placeholder="25.197197" value="${esc(previo.latitud ?? '')}"></label>
      <label>Longitude <input id="ubi-lo" inputmode="decimal" placeholder="55.274376" value="${esc(previo.longitud ?? '')}"></label>
    </div>
    <p class="note" id="ubi-enlace"></p>
    <div class="row">
      <button class="btn green" type="button" id="ubi-guardar">Save the location</button>
      <button class="btn ghost" type="button" id="ubi-cancelar">Cancel</button>
    </div>
    <p class="note" id="ubi-msg"></p>`;
  document.body.append(dlg);
  dlg.showModal();

  const enlace = dlg.querySelector('#ubi-enlace');
  const pinta = () => {
    const la = dlg.querySelector('#ubi-la').value.trim();
    const lo = dlg.querySelector('#ubi-lo').value.trim();
    enlace.innerHTML = la && lo
      ? `<a target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=${encodeURIComponent(la)}&mlon=${encodeURIComponent(lo)}#map=17/${encodeURIComponent(la)}/${encodeURIComponent(lo)}">Check the pin on OpenStreetMap</a>`
      : '';
  };
  dlg.querySelector('#ubi-la').addEventListener('input', pinta);
  dlg.querySelector('#ubi-lo').addEventListener('input', pinta);
  pinta();

  dlg.querySelector('#ubi-cancelar').onclick = () => { dlg.remove(); };
  dlg.querySelector('#ubi-guardar').onclick = async () => {
    const msg = dlg.querySelector('#ubi-msg');
    const latitud = Number(dlg.querySelector('#ubi-la').value);
    const longitud = Number(dlg.querySelector('#ubi-lo').value);
    msg.textContent = 'Saving…';
    try {
      await api.devSetLocation(unidadId, { latitud, longitud });
      dlg.remove();
      DATOS = null;
      await viewDevProperties();
    } catch (e) {
      msg.textContent = e.message ?? 'It did not go through';
    }
  };
}

export async function viewDevProperties() {
  await conDatos('#/dev/properties', (x) => `
    ${avisosDeCabecera(x.yo)}
    <div class="dev-dos">
      ${tarjetaGrafica({ titulo: 'The book, by state', icono: 'pulso', id: 'dev-grafica-unidades',
        leyenda: leyendaDe(estadosDelLibro(x.unidades.resumen ?? {})) })}
      ${tarjetaGrafica({ titulo: 'Units per project', icono: 'edificio', id: 'dev-grafica-proyectos',
        nota: 'How many units each project has, against the biggest one.' })}
    </div>
    <section class="mod">
      <header>${ico('casa', 15)}<h4>Properties</h4>
        <span class="muted">${esc(x.unidades.resumen?.inventario_aed ?? '')}</span></header>
      <p class="note">Every unit of the organisation: what it is, where it is, and where its listing
        stands. Open one to see it exactly as the buyer sees it.</p>
      ${barraHerramientas({ sitio: 'Unit or project',
        orden: [['nombre', 'Unit A–Z'], ['precio_desc', 'Price ↓'], ['precio_asc', 'Price ↑']] })}
      <div id="dev-filas-caja"></div>
    </section>`,
  `<a class="btn green" href="#/dev/properties/nueva">${ico('casa', 15)} Put a property up</a>`);

  const suyas = (DATOS.unidades.unidades ?? []).map((u) => ({
    ...u, precio_num: Number(String(u.precio_aed ?? '').replace(/[^0-9.]/g, '')) || 0,
  }));
  const caja = view().querySelector('#dev-filas-caja');
  herramientas(view().querySelector('.dev-main'), {
    datos: suyas,
    texto: (u) => `${tipoLabel(u.tipo)} ${u.proyecto?.nombre ?? ''} ${u.comunidad ?? ''} ${u.anuncio?.referencia ?? ''}`,
    pintar: (filas) => {
      caja.innerHTML = tabla(
        [['Unit', ''], ['Project', ''], ['Map', ''], ['Availability', ''], ['Listing', ''], ['Price', 'num']],
        filas.length ? filas.map((u) => `
          <tr data-ir="#/unit/${esc(u.unidad_id)}">
            <td><b>${esc(tipoLabel(u.tipo))}${u.habitaciones ? ` · ${u.habitaciones} bed` : ''}</b>
              <small>${[
                u.superficie_sqft ? `${u.superficie_sqft.toLocaleString('en-GB')} sqft` : null,
                u.comunidad,
                u.estado_obra ? (OBRA[u.estado_obra] ?? u.estado_obra) : null,
                u.entrega_prevista ? `handover ${u.entrega_prevista}` : null,
              ].filter(Boolean).map(esc).join(' · ')}</small></td>
            <td>${esc(u.proyecto?.nombre ?? '')}</td>
            <td>${u.latitud && u.longitud
              ? etiqueta('On the map', 'green')
              : `<button class="btn ghost sm" type="button" data-ubicar="${esc(u.unidad_id)}">Set the location</button>`}</td>
            <td>${etiqueta(DISPONIBILIDAD[u.disponibilidad] ?? u.disponibilidad, u.disponibilidad === 'available' ? 'green' : '')}</td>
            <td>${u.anuncio ? tagEstado(u.anuncio.estado, ANUNCIO, ['approved'], ['returned', 'rejected', 'suspended']) : etiqueta('No listing')}</td>
            <td class="num">${esc(u.precio_aed)}</td>
            <td class="abrir">${ico('derecha', 15)}</td>
          </tr>`).join('') : '<tr><td colspan="7" class="note">Nothing matches those tools.</td></tr>');
    },
    csv: (filas) => [
      ['unit', 'project', 'community', 'price', 'availability', 'listing', 'reference'],
      ...filas.map((u) => [tipoLabel(u.tipo), u.proyecto?.nombre ?? '', u.comunidad ?? '', u.precio_aed ?? '',
        DISPONIBILIDAD[u.disponibilidad] ?? u.disponibilidad ?? '',
        u.anuncio ? (ANUNCIO[u.anuncio.estado] ?? u.anuncio.estado) : 'No listing', u.anuncio?.referencia ?? '']),
    ],
  });

  // Después de pintar, no antes: el constructor devuelve texto y en ese momento el DOM todavía no
  // existe. Enganchar dentro del constructor dejaba un botón que no hacía nada al pulsarlo.
  for (const b of document.querySelectorAll('[data-ubicar]')) {
    b.addEventListener('click', (ev) => { ev.stopPropagation(); ubicarUnidad(b.dataset.ubicar, b); });
  }
}

/**
 * Putting a property up. The platform walks it in four steps, and each one is a call of its own: the
 * unit, then the listing over it, then the media, then the submission to LNRE's review. Nothing is
 * published by this screen: the review is a human decision.
 */
export async function viewDevNuevaPropiedad() {
  await conDatos('#/dev/properties', (x) => `
    ${avisosDeCabecera(x.yo)}
    <section class="mod">
      <header>${ico('casa', 15)}<h4>Put a property up</h4>
        <a href="#/dev/properties">← Properties</a></header>
      <nav class="dev-sec" id="dev-sec" aria-label="Sections of the property">
        ${SECCIONES_ALTA.map(([clave, texto, icono], i) => `
          <button type="button" class="${i === 0 ? 'on' : ''}" data-sec="${clave}"
            aria-pressed="${i === 0}">${ico(icono, 14)}<span>${esc(texto)}</span></button>`).join('')}
      </nav>

      <form class="dev-form dev-form-sec" id="dev-nueva">
        <fieldset data-sec="unidad">
          <legend>Where does it live?</legend>
          <div class="dev-form-2">
            <label>Project
              <select name="proyecto_id" required>
                <option value="">, </option>
                ${(x.proyectos.proyectos ?? []).map((p) => `<option value="${esc(p.id)}">${esc(p.nombre)} · ${esc(p.ciudad ?? '')}</option>`).join('')}
              </select></label>
          </div>
          <p class="note">A unit always belongs to a project. No project yet? Create one in
            <a href="#/dev/projects">Projects</a> first.</p>
        </fieldset>

        <fieldset data-sec="unidad">
          <legend>The unit</legend>
          <div class="dev-form-2">
            <label>Type
              <select name="tipo" required>
                ${['apartment', 'villa', 'townhouse', 'penthouse', 'hotel', 'retail', 'office', 'land']
                  .map((t) => `<option value="${t}">${esc(tipoLabel(t))}</option>`).join('')}
              </select></label>
            <label>Emirate <input name="emirato" required placeholder="Dubai"></label>
            <label>Community <input name="comunidad" placeholder="Downtown Dubai"></label>
            <label>Bedrooms <input name="habitaciones" type="number" min="0" step="1" placeholder="2"></label>
            <label>Bathrooms <input name="banos" type="number" min="0" step="1" placeholder="2"></label>
            <label>Size (sqft) <input name="superficie_sqft" type="number" min="0" step="1" placeholder="1200"></label>
            <label>Price (AED) <input name="precio_aed" required inputmode="decimal" placeholder="1850000"></label>
            <label>Build state
              <select name="estado_obra" required>
                <option value="ready">Ready</option>
                <option value="off_plan">Off plan</option>
              </select></label>
            <label>Handover <input name="entrega_prevista" placeholder="Q4 2027"></label>
          </div>
          <p class="note">The price is kept in fils, AED 1,850,000.00 is 185,000,000 fils, so the
            contract never carries a rounded decimal.</p>

          <div class="dev-calc" id="dev-calc">
            <span class="dev-etiqueta">The price in digital assets · a calculator, not a quote</span>
            <div class="dev-calc-tasas">
              <label>1 USDT =
                <input name="tasa_usdt" inputmode="decimal" placeholder="3.6725"> <span>AED</span></label>
              <label>1 BNB =
                <input name="tasa_bnb" inputmode="decimal" placeholder="2400"> <span>AED</span></label>
            </div>
            <p class="note">The platform has no rate feed yet, so the rate is the one you write, the
              one you are quoting with. It is stamped with its moment and it is never a promise: the
              contract price is the one in dirhams, and BR-002 says the digital asset figure is a time-bounded
              quote.</p>
            <div class="dev-calc-salida" id="dev-calc-salida">Type the rate and the price: the
              equivalent appears here.</div>
            <div class="dev-calc-vuelta">
              <label>I want to receive
                <input name="objetivo" inputmode="decimal" placeholder="500000"></label>
              <label class="dev-calc-activo">
                <select name="objetivo_activo">${ACTIVOS_CAMBIO.map(([a, t]) => `<option value="${esc(a)}">${esc(t)}</option>`).join('')}</select></label>
              <button class="btn ghost" type="button" id="dev-calc-pon">Set the price in AED</button>
            </div>
          </div>
        </fieldset>

        <fieldset data-sec="listing">
          <legend>The listing</legend>
          <div class="dev-form-2">
            <label>Title <input name="titulo" required placeholder="Unit 12 · apartment in Downtown Dubai"></label>
            <label>Advertising permit <input name="permiso_numero" maxlength="40" placeholder="12345678"></label>
            <label>Authority <input name="permiso_autoridad" maxlength="40" placeholder="DLD"></label>
          </div>
          <label class="dev-ancho">Description
            <textarea name="descripcion" rows="3" placeholder="What is worth saying about it."></textarea></label>
          <p class="note">The advertising permit is <b>declared, not checked</b>: LNRE looks at it when
            it reviews the listing.</p>
        </fieldset>

        <fieldset data-sec="fotos">
          <legend>Photographs</legend>
          <label class="dev-ancho">Photographs of the property
            <span class="dev-archivo"><input type="file" name="fotos" accept="image/jpeg,image/png" multiple class="solo-lector" data-archivo="fotos"><span class="btn-archivo" role="button" tabindex="0" data-abre="fotos">Choose files</span><span class="archivo-dicho" data-dice="fotos">No file chosen</span></span>
            <span class="note">JPEG or PNG, up to 4 MiB each. The first one is the cover of the
              listing. They are stored by their content and served by URL: the buyer sees them, and so
              does Verysset.</span></label>
        </fieldset>

        <fieldset data-sec="papeles">
          <legend>The papers · what Verysset reads</legend>
          <div class="dev-form-2">
            <label>What are these papers?
              <select name="tipo_papel">
                <option value="titulo">Title deed</option>
                <option value="permiso">Advertising permit</option>
                <option value="plano">Plan</option>
                <option value="propiedad">Ownership evidence</option>
                <option value="otro">Something else</option>
              </select></label>
          </div>
          <label class="dev-ancho">Files
            <span class="dev-archivo"><input type="file" name="papeles" accept="application/pdf,image/jpeg,image/png" multiple class="solo-lector" data-archivo="papeles"><span class="btn-archivo" role="button" tabindex="0" data-abre="papeles">Choose files</span><span class="archivo-dicho" data-dice="papeles">No file chosen</span></span>
            <span class="note">PDF, JPEG or PNG. <b>This is where Verysset takes what it verifies</b>,
              together with the data of the unit: without the papers there is no verification and no
              badge. They are private, the buyer never sees them, Verysset and LNRE do.</span></label>
        </fieldset>

        <fieldset data-sec="video">
          <legend>Video</legend>
          <label class="dev-ancho">URL of the video
            <input name="video_url" type="url" placeholder="https://…">
            <span class="note">A link to the video of the property (YouTube, Vimeo, the developer's
              own server). The platform stores the link, it does not host the file.</span></label>
        </fieldset>

        <fieldset data-sec="tour">
          <legend>3D tour</legend>
          <label class="dev-ancho">URL of the tour
            <input name="tour_url" type="url" placeholder="https://…">
            <span class="note">Matterport or whatever the developer uses. It is what the buyer opens
              from the sheet, next to the photographs.</span></label>
        </fieldset>

        <fieldset data-sec="planos">
          <legend>Plans</legend>
          <label class="dev-ancho">Files or links
            <span class="dev-archivo"><input type="file" name="planos" accept="image/jpeg,image/png" multiple class="solo-lector" data-archivo="planos"><span class="btn-archivo" role="button" tabindex="0" data-abre="planos">Choose files</span><span class="archivo-dicho" data-dice="planos">No file chosen</span></span>
            <span class="note">JPEG or PNG, up to 4 MiB each. A plan is what a buyer reads before
              deciding, and it is also part of what Verysset checks.</span></label>
          <label class="dev-ancho">Or a link to the plan
            <input name="plano_url" type="url" placeholder="https://…"></label>
        </fieldset>

        <fieldset data-sec="extras">
          <legend>Amenities and the rest of the unit</legend>
          <div class="dev-form-2">
            <label>Furnished
              <select name="amueblado">
                <option value="">Not stated</option>
                <option value="true">Furnished</option>
                <option value="false">Unfurnished</option>
              </select></label>
            <label>Tenure
              <select name="tenencia">
                <option value="">Not stated</option>
                <option value="freehold">Freehold</option>
                <option value="leasehold">Leasehold</option>
              </select></label>
            <label>Use
              <select name="uso">
                <option value="">Not stated</option>
                <option value="residential">Residential</option>
                <option value="commercial">Commercial</option>
                <option value="mixed">Mixed</option>
              </select></label>
            <label>Balcony (sqft) <input name="balcon_sqft" type="number" min="0" step="1" placeholder="120"></label>
            <label>Parking spaces <input name="plazas_parking" type="number" min="0" step="1" placeholder="1"></label>
            <label>Payment plan <input name="plan_pagos" maxlength="40" placeholder="40/60 · handover 2027"></label>
          </div>
          <div class="dev-ancho">
            <span class="dev-etiqueta">What it has</span>
            <div class="dev-marcas" id="dev-amenidades">
              ${Object.entries(AMENIDADES).map(([k, v]) => `
                <label class="dev-marca-caja">
                  <input type="checkbox" name="amenidad" value="${esc(k)}"><span>${esc(v)}</span></label>`).join('')}
            </div>
            <span class="note">Only what is checked is published. An amenity declared and not there is
              a lie the buyer finds on the first visit.</span>
          </div>
        </fieldset>

        <fieldset data-sec="mapa">
          <legend>Location on the map</legend>
          <div class="dev-form-2">
            <label>Latitude <input name="latitud" inputmode="decimal" placeholder="25.197197"></label>
            <label>Longitude <input name="longitud" inputmode="decimal" placeholder="55.274376"></label>
          </div>
          <p class="note">The unit appears on the buyer's map with these two numbers, and
            <b>without them the listing cannot be sent to review</b>: an offer that is on the list and
            missing from the map is a hole nobody sees. Nothing is invented for it — and if you get a
            number wrong, it can be corrected later from Properties.</p>
          <p class="note" id="dev-mapa-enlace" hidden></p>
        </fieldset>

        <fieldset data-sec="revision">
          <legend>Before sending it</legend>
          <p class="note" id="dev-repaso">The property is created as a draft and sent to LNRE's review.
            Checklist loading…</p>
          <div class="dev-repaso" id="dev-repaso-lista"></div>
        </fieldset>

        <div class="dev-form-pie">
          <button class="btn green" type="submit">${ico('casa', 15)} Put it up</button>
          <span class="note">The unit and the listing are created as drafts, the files are stored, and
            the listing is sent to LNRE's review. Publishing is a human decision and is not taken
            here.</span>
        </div>
        <ol class="dev-progreso" id="dev-progreso" hidden></ol>
        ${respuestaForm('dev-nueva')}
      </form>
    </section>`, '', 'Put a property up');

  const form = view().querySelector('#dev-nueva');
  const progreso = view().querySelector('#dev-progreso');
  const nav = view().querySelector('#dev-sec');
  const paneles = [...form.querySelectorAll('[data-sec]')];

  /** The menu is the door: one section at a time, and the one you are in says so. */
  const mostrar = (clave) => {
    for (const panel of paneles) panel.hidden = panel.dataset.sec !== clave;
    nav.querySelectorAll('[data-sec]').forEach((b) => {
      const on = b.dataset.sec === clave;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    if (clave === 'revision') repasar();
  };
  nav.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-sec]');
    if (b) mostrar(b.dataset.sec);
  });
  mostrar('unidad');

  // The map link, as soon as the two numbers are there: the seller checks the pin before sending it.
  const enlace = view().querySelector('#dev-mapa-enlace');
  const pintaEnlace = () => {
    const la = form.querySelector('[name="latitud"]').value.trim();
    const lo = form.querySelector('[name="longitud"]').value.trim();
    if (!la || !lo) { enlace.hidden = true; return; }
    enlace.hidden = false;
    enlace.innerHTML = `${ico('pin', 13)} <a target="_blank" rel="noopener"
      href="https://www.openstreetmap.org/?mlat=${encodeURIComponent(la)}&mlon=${encodeURIComponent(lo)}#map=17/${encodeURIComponent(la)}/${encodeURIComponent(lo)}"
      >Check the pin on OpenStreetMap</a>`;
  };
  form.querySelector('[name="latitud"]').addEventListener('input', pintaEnlace);
  form.querySelector('[name="longitud"]').addEventListener('input', pintaEnlace);

  // ---------------------------------------------------------------- la calculadora del precio
  const calc = view().querySelector('#dev-calc');
  const enTasa = (a) => form.querySelector(`[name="tasa_${a.toLowerCase()}"]`);
  const enPrecio = form.querySelector('[name="precio_aed"]');
  const salida = view().querySelector('#dev-calc-salida');

  // The rates it finds are the ones already in force, if any: the calculator and the cards of the
  // marketplace read the same number.
  for (const [activo] of ACTIVOS_CAMBIO) {
    const t = tasa(activo);
    if (t) enTasa(activo).value = String(t);
  }

  const calcula = () => {
    for (const [activo] of ACTIVOS_CAMBIO) fijarTasa(activo, Number(enTasa(activo).value) || null);
    const fils = Math.round((Number(enPrecio.value) || 0) * 100);
    if (!fils || !ACTIVOS_CAMBIO.some(([a]) => tasa(a))) {
      salida.innerHTML = 'Type the rate and the price: the equivalent appears here.';
      return;
    }
    salida.innerHTML = ACTIVOS_CAMBIO.map(([activo]) => {
      const v = equivalencia(fils, activo);
      if (v === null) return '';
      const decimales = activo === 'USDT' ? 2 : 4;
      return `<span><b>${esc(money(fils))}</b> ≈ <b>${v.toLocaleString('en-GB',
        { maximumFractionDigits: decimales })} ${esc(activo)}</b>
        <i>1 ${esc(activo)} = AED ${esc(tasaTexto(activo))}</i></span>`;
    }).join('');
    salida.insertAdjacentHTML('beforeend',
      '<span class="dev-calc-aviso">Indicative, at the rate you wrote, and only for as long as it holds: '
      + 'the contract price is the one in dirhams.</span>');
  };
  calc.addEventListener('input', calcula);
  // The other way round: a seller who knows what they want to receive gets the price in dirhams.
  view().querySelector('#dev-calc-pon').addEventListener('click', () => {
    const activo = form.querySelector('[name="objetivo_activo"]').value;
    const quiere = Number(form.querySelector('[name="objetivo"]').value) || 0;
    const t = Number(enTasa(activo).value) || 0;
    if (!quiere || !t) {
      salida.innerHTML = 'Write how much you want to receive, and the rate.';
      return;
    }
    const aed = quiere * t;
    enPrecio.value = aed.toFixed(2);
    calcula();
  });
  calcula();

  /** The docket of what the property carries, so nothing is forgotten before it goes to LNRE. */
  const repasar = () => {
    const f = Object.fromEntries(new FormData(form));
    const n = (k) => (form.querySelector(`[name="${k}"]`)?.files?.length ?? 0);
    const marcas = form.querySelectorAll('input[name="amenidad"]:checked').length;
    const lineas = [
      [f.proyecto_id, 'A project to hang the unit on'],
      [f.tipo && f.emirato && f.precio_aed, 'The unit: type, emirate and price'],
      [f.estado_obra, 'Ready or off plan'],
      [f.titulo, 'The title of the listing'],
      [n('fotos'), 'At least one photograph (the first one is the cover)'],
      [f.video_url, 'A video, if there is one'],
      [f.tour_url, 'A 3D tour, if there is one'],
      [n('planos') || f.plano_url, 'A plan'],
      [marcas, 'Amenities declared'],
      [f.latitud && f.longitud, 'The pin on the map'],
      [n('papeles'), 'The papers Verysset reads'],
    ];
    const caja = view().querySelector('#dev-repaso-lista');
    caja.innerHTML = lineas.map(([ok, texto]) => `<span class="${ok ? 'si' : 'no'}">${ok ? '✓' : ', '} ${esc(texto)}</span>`).join('');
    const faltan = lineas.filter(([ok]) => !ok).length;
    view().querySelector('#dev-repaso').innerHTML = faltan
      ? `<b>${faltan}</b> thing(s) still missing. Nothing stops the submission, but what is missing is
         what the buyer (and Verysset) will not see.`
      : 'Everything is there. Sending it puts it in LNRE\'s review queue.';
  };
  const apunta = (texto, estado = 'on') => {
    progreso.hidden = false;
    const li = document.createElement('li');
    li.className = estado;
    li.textContent = texto;
    progreso.appendChild(li);
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form));
    const num = (v) => (v === '' || v === undefined ? undefined : Number(v));
    const fotos = [...(form.querySelector('input[name="fotos"]')?.files ?? [])];
    const papeles = [...(form.querySelector('input[name="papeles"]')?.files ?? [])];
    progreso.innerHTML = '';
    // The two answers of the form are cleared at the start of a run, not shown empty.
    const err0 = view().querySelector('#dev-nueva-error');
    const ok0 = view().querySelector('#dev-nueva-ok');
    if (err0) err0.hidden = true;
    if (ok0) ok0.hidden = true;

    try {
      // 1 · the unit
      apunta('Storing the unit…');
      const amenidades = [...form.querySelectorAll('input[name="amenidad"]:checked')].map((i) => i.value);
      const unidad = await api.devUnitCreate(f.proyecto_id, {
        tipo: f.tipo, emirato: f.emirato, comunidad: f.comunidad || undefined,
        habitaciones: num(f.habitaciones), banos: num(f.banos),
        superficie_sqft: num(f.superficie_sqft),
        // The money rule: the platform takes integer fils, never a rounded decimal.
        precio_fils: Math.round(Number(f.precio_aed) * 100),
        estado_obra: f.estado_obra,
        entrega_prevista: f.entrega_prevista || undefined,
        // The rest of what a sheet shows: the structure, the legal side and what it has.
        balcon_sqft: num(f.balcon_sqft), plazas_parking: num(f.plazas_parking),
        amueblado: f.amueblado === '' ? undefined : f.amueblado === 'true',
        tenencia: f.tenencia || undefined, uso: f.uso || undefined,
        plan_pagos: f.plan_pagos || undefined,
        amenidades: amenidades.length ? amenidades : undefined,
        latitud: num(f.latitud), longitud: num(f.longitud),
      });

      // 2 · the listing over it
      apunta('Storing the listing…');
      const lista = await api.devListingCreate({
        unidad_id: unidad.unidad_id,
        titulo: f.titulo,
        descripcion: f.descripcion || undefined,
        permiso_numero: f.permiso_numero || undefined,
        permiso_autoridad: f.permiso_autoridad || undefined,
      });
      const listingId = lista?.listing_id ?? lista?.id;
      if (!listingId) throw new Error('the platform did not answer the listing it stored');

      // 3 · the photographs: each one is stored and hung on the listing, the first as the cover
      for (const [i, foto] of fotos.entries()) {
        apunta(`Storing photograph ${i + 1} of ${fotos.length}…`);
        const subida = await api.subirImagen(foto);
        await api.devListingMedia(listingId, {
          tipo: 'foto', url: subida.url, orden: i, es_principal: i === 0,
        });
      }
      if (!fotos.length) apunta('No photographs: the listing will go up without them.', 'ojo');

      // 3b · the rest of the media: a video and a 3D tour are links, a plan is a file
      let orden = fotos.length;
      const planos = [...(form.querySelector('input[name="planos"]')?.files ?? [])];
      for (const [i, plano] of planos.entries()) {
        apunta(`Storing plan ${i + 1} of ${planos.length}…`);
        const subida = await api.subirImagen(plano);
        await api.devListingMedia(listingId, { tipo: 'plano', url: subida.url, orden: orden + i });
      }
      orden += planos.length;
      if (f.plano_url) {
        apunta('Storing the link to the plan…');
        await api.devListingMedia(listingId, { tipo: 'plano', url: f.plano_url, orden });
        orden += 1;
      }
      if (f.video_url) {
        apunta('Storing the video…');
        await api.devListingMedia(listingId, { tipo: 'video', url: f.video_url, orden });
        orden += 1;
      }
      if (f.tour_url) {
        apunta('Storing the 3D tour…');
        await api.devListingMedia(listingId, { tipo: 'tour3d', url: f.tour_url, orden });
      }

      // 4 · the papers: what Verysset reads to verify the asset
      for (const [i, papel] of papeles.entries()) {
        apunta(`Storing paper ${i + 1} of ${papeles.length}…`);
        await api.subirDocumento(papel, {
          sujeto_tipo: 'unidad', sujeto_id: unidad.unidad_id,
          tipo: f.tipo_papel, nombre: papel.name,
        });
      }
      if (!papeles.length) {
        apunta('No papers: Verysset has nothing to verify with, so there will be no badge.', 'ojo');
      }

      // 5 · and to the review: publishing is LNRE's decision, not this screen's
      apunta('Sending it to LNRE\'s review…');
      await api.devListingSubmit(listingId);
      apunta('Done: submitted to review.', 'hecho');

      DATOS = null;
      diRespuesta('dev-nueva', true,
        `Unit, listing, ${fotos.length} photograph(s) and ${papeles.length} paper(s) stored. `
        + `The listing is <b>under LNRE's review</b>, publishing is their decision.`);
    } catch (err) {
      apunta('Stopped here.', 'error');
      diRespuesta('dev-nueva', false, err);
    }
  });
}

/* ---------------------------------------------------------------- Projects */

export async function viewDevProjects() {
  await conDatos('#/dev/projects', (x) => {
    const suyas = x.unidades.unidades ?? [];
    const tarjetas = (x.proyectos.proyectos ?? []).map((p) => {
      const dentro = suyas.filter((u) => u.proyecto.id === p.id);
      const publicadas = dentro.filter((u) => u.anuncio?.estado === 'approved').length;
      const retenidas = dentro.filter((u) => u.disponibilidad === 'held').length;
      const valor = dentro.reduce((s, u) => s + filsDe(u), 0);
      return `
        <section class="mod">
          <header>${ico('edificio', 15)}<h4>${esc(p.nombre)}</h4>
            <span class="muted">${dentro.length} unit${dentro.length === 1 ? '' : 's'}</span></header>
          <div class="dev-mini">
            <span><b>${publicadas}</b> published</span>
            <span><b>${retenidas}</b> on hold</span>
            <span><b>${esc(money(valor))}</b> book value</span>
            ${p.ciudad ? `<span>${ico('pin', 13)} ${esc(p.ciudad)}</span>` : ''}
            <a href="#/project/${esc(p.id)}">Open in the marketplace →</a>
          </div>
          <!-- El avance del mes: lo declara el promotor, y así lo lee el comprador. Un mes, un
               porcentaje y una nota; la corrección de un mes se guarda como otra versión. -->
          <form class="dev-form dev-avance" data-proyecto="${esc(p.id)}">
            <div class="dev-form-2">
              <label>Month <input name="periodo" required placeholder="2026-10"></label>
              <label>Completion % <input name="avance" type="number" min="0" max="100" step="0.1" required placeholder="45"></label>
            </div>
            <label class="dev-ancho">What happened this month <input name="nota" placeholder="Facade finished"></label>
            <div class="dev-form-pie">
              <button class="btn sm verde" type="submit">Declare the month</button>
              <span class="note" data-avance-msg></span>
            </div>
          </form>
          <div class="list">
            ${dentro.slice(0, 4).map((u) => `
              <a class="item" href="#/unit/${esc(u.unidad_id)}">
                <div class="row-between">
                  <b>${esc(tipoLabel(u.tipo))}${u.habitaciones ? ` · ${u.habitaciones} bed` : ''}</b>
                  <span class="muted">${esc(u.precio_aed)}</span>
                </div>
                <span class="when">${[
                  u.anuncio ? (ANUNCIO[u.anuncio.estado] ?? u.anuncio.estado) : 'No listing',
                  DISPONIBILIDAD[u.disponibilidad] ?? u.disponibilidad, u.anuncio?.referencia,
                ].filter(Boolean).map(esc).join(' · ')}</span>
              </a>`).join('')}
            ${dentro.length > 4 ? `<p class="note">…and ${dentro.length - 4} more in Properties.</p>` : ''}
            ${dentro.length === 0 ? '<p class="note">No unit declared in this project yet.</p>' : ''}
          </div>
        </section>`;
    }).join('');

    return `
      ${avisosDeCabecera(x.yo)}
      <div class="dev-dos dev-dos-arriba">
        <div>${tarjetas || empty('No project yet', 'A project is where units live.')}</div>
        <div>
        ${tarjetaGrafica({ titulo: 'Units per project', icono: 'edificio', id: 'dev-grafica-proyectos',
          alto: 150, nota: 'How many units each project has, against the biggest one.' })}
        <section class="mod">
          <header>${ico('pluma', 15)}<h4>New project</h4></header>
          <form class="dev-form" id="dev-nuevo-proyecto">
            <div class="dev-form-2">
              <label>Name <input name="nombre" required placeholder="LNRE Hills II"></label>
              <label>City <input name="ciudad" required placeholder="Dubai"></label>
              <label>Emirate <input name="emirato" required placeholder="Dubai"></label>
              <label>Community <input name="comunidad" placeholder="Business Bay"></label>
            </div>
            <label class="dev-ancho">Description <textarea name="descripcion" rows="2"></textarea></label>
            <label class="dev-ancho">Who pays the DLD?
              <select name="dld_modo">
                <option value="comprador" selected>The buyer pays it (4 % of the price)</option>
                <option value="mitad">Shared 50/50 (2 % each side)</option>
                <option value="desarrollador">The developer pays it (an offer)</option>
              </select>
              <span class="note">The Dubai Land Department fee is 4 % of the price. In this market it is
                often the developer who absorbs it as a promotion, and sometimes it is split. What you
                choose here is what the buyer is told on the property page, and what the purchase is
                settled with.</span>
            </label>
            <div class="dev-form-pie">
              <label class="dev-ancho">Image of the project
                <span class="dev-archivo">
                  <input type="file" name="imagen" accept="image/jpeg,image/png" class="solo-lector" data-archivo="imagen">
                  <span class="btn-archivo" role="button" tabindex="0" data-abre="imagen">Choose an image</span>
                  <span class="archivo-dicho" data-dice="imagen">No file chosen</span>
                </span>
                <span class="note">JPEG or PNG. It is uploaded when you create the project, and the
                  project keeps the address the platform gives it.</span>
              </label>
              <label class="dev-ancho">Video of the project
                <span class="dev-archivo">
                  <input type="file" name="video" accept="video/mp4,video/webm" class="solo-lector" data-archivo="video">
                  <span class="btn-archivo" role="button" tabindex="0" data-abre="video">Choose a video</span>
                  <span class="archivo-dicho" data-dice="video">No file chosen</span>
                </span>
                <span class="note">MP4 or WebM. Many projects have one, and it is uploaded the same way
                  as the image, when the project is created.</span>
              </label>
              <button class="btn green" type="submit">${ico('edificio', 15)} Create the project</button>
            </div>
            <p class="note">Created as a draft, and only this organisation can see it.</p>
            ${respuestaForm('dev-proy')}
          </form>
        </section>
        </div>
      </div>`;
  });

  const f = view().querySelector('#dev-nuevo-proyecto');
  f?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const datos = Object.fromEntries(new FormData(f));
      const archivo = f.querySelector('[name="imagen"]')?.files?.[0] ?? null;
      delete datos.imagen;
      const archivoVideo = f.querySelector('[name="video"]')?.files?.[0] ?? null;
      delete datos.video;
      if (archivoVideo) {
        // Igual que la imagen: si el vídeo no se puede subir, el proyecto se crea sin él y se dice.
        try {
          const rv = await api.subirVideo(archivoVideo);
          datos.video_url = rv?.url ?? null;
        } catch {
          datos.video_url = null;
        }
      }
      if (archivo) {
        const subida = new FormData();
        subida.append('archivo', archivo);
        const r = await api.subirImagen(subida);
        // La dirección que devuelve la plataforma, no una ruta inventada: si la subida falla, el
        // proyecto no se crea con una imagen rota, se crea sin imagen y el aviso lo dice.
        datos.imagen_url = r?.url ?? null;
      }
      await api.devProjectCreate(datos);
      DATOS = null;
      diRespuesta('dev-proy', true, 'Project created as a draft.');
      setTimeout(() => viewDevProjects(), 900);
    } catch (err) {
      diRespuesta('dev-proy', false, err);
    }
  });

  // El avance mensual: cada tarjeta de proyecto lleva su formulario, y todos se enganchan igual.
  for (const form of view().querySelectorAll('.dev-avance')) {
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const msg = form.querySelector('[data-avance-msg]');
      const datos = Object.fromEntries(new FormData(form));
      msg.className = 'note';
      msg.textContent = 'Sending…';
      try {
        const r = await api.devDeclararAvance(form.dataset.proyecto, {
          periodo: String(datos.periodo ?? '').trim(),
          avance_pb: Math.round(Number(datos.avance) * 100),
          nota: String(datos.nota ?? '').trim() || null,
        });
        msg.className = 'note ok';
        msg.textContent = `Declared: ${r.porcentaje} · ${r.periodo_etiqueta}`;
        form.reset();
      } catch (e) {
        msg.className = 'note err';
        msg.textContent = e.message || 'It did not go through';
      }
    });
  }

}

/* ---------------------------------------------------------------- Listings */

export async function viewDevListings() {
  await conDatos('#/dev/listings', (x) => `
    ${avisosDeCabecera(x.yo)}
    <div class="dev-dos">
      ${tarjetaGrafica({ titulo: 'Where the listings stand', icono: 'etiqueta', id: 'dev-grafica-anuncios',
        leyenda: leyendaDe(porAnuncio(x.unidades.unidades ?? [])) })}
      ${tarjetaGrafica({ titulo: 'Units per project', icono: 'edificio', id: 'dev-grafica-proyectos',
        nota: 'How many units each project has, against the biggest one.' })}
    </div>
    <section class="mod">
      <header>${ico('etiqueta', 15)}<h4>Listings</h4>
        <a href="#/dev/properties/nueva">Put a property up →</a></header>
      <p class="note">A listing is the advertisement over a unit, and it walks in one direction:
        draft → submitted → under review → published. Material changes, the unit, the evidence, the
        price, the payment plan, send it back to review.</p>
      ${barraHerramientas({ sitio: 'Unit, reference or project',
        estados: [['draft', 'Draft'], ['submitted', 'Submitted'], ['in_review', 'Under review'],
          ['approved', 'Published'], ['returned', 'Returned'], ['rejected', 'Rejected'],
          ['suspended', 'Suspended'], ['sin_anuncio', 'Without listing']],
        orden: [['nombre', 'Unit A–Z'], ['estado', 'State'], ['precio_desc', 'Price ↓']] })}
      <div id="dev-filas-caja"></div>
    </section>`);

  const suyas = (DATOS.unidades.unidades ?? []).map((u) => ({
    ...u, precio_num: Number(String(u.precio_aed ?? '').replace(/[^0-9.]/g, '')) || 0,
    estado_anuncio: u.anuncio?.estado ?? 'sin_anuncio',
  }));
  const caja = view().querySelector('#dev-filas-caja');
  herramientas(view().querySelector('.dev-main'), {
    datos: suyas,
    estado: (u) => u.estado_anuncio,
    texto: (u) => `${tipoLabel(u.tipo)} ${u.proyecto?.nombre ?? ''} ${u.anuncio?.referencia ?? ''} ${ANUNCIO[u.estado_anuncio] ?? ''}`,
    pintar: (filas) => {
      caja.innerHTML = tabla(
        [['Unit', ''], ['Reference', ''], ['State', ''], ['Permit', ''], ['Price', 'num']],
        filas.length ? filas.map((u) => `
          <tr data-ir="#/unit/${esc(u.unidad_id)}">
            <td><b>${esc(tipoLabel(u.tipo))}${u.habitaciones ? ` · ${u.habitaciones} bed` : ''}</b>
              <small>${esc(u.proyecto?.nombre ?? '')}${u.anuncio?.promocionado ? ' · promoted' : ''}</small></td>
            <td>${u.anuncio?.referencia ? `<code>${esc(u.anuncio.referencia)}</code>` : '<span class="muted">, </span>'}</td>
            <td>${u.anuncio ? tagEstado(u.anuncio.estado, ANUNCIO, ['approved'], ['returned', 'rejected', 'suspended']) : etiqueta('No listing')}</td>
            <td>${u.anuncio?.permiso_numero
              ? `${esc(u.anuncio.permiso_autoridad ?? '')} ${esc(u.anuncio.permiso_numero)}`
              : '<span class="muted">, </span>'}</td>
            <td class="num">${esc(u.precio_aed)}</td>
            <td class="abrir">${ico('derecha', 15)}</td>
          </tr>`).join('') : '<tr><td colspan="6" class="note">Nothing matches those tools.</td></tr>');
    },
    csv: (filas) => [
      ['unit', 'project', 'reference', 'state', 'permit_authority', 'permit_number', 'price'],
      ...filas.map((u) => [tipoLabel(u.tipo), u.proyecto?.nombre ?? '', u.anuncio?.referencia ?? '',
        ANUNCIO[u.estado_anuncio] ?? 'No listing', u.anuncio?.permiso_autoridad ?? '',
        u.anuncio?.permiso_numero ?? '', u.precio_aed ?? '']),
    ],
  });
}

/* ---------------------------------------------------------------- Verification (Verysset) */

/**
 * The seal, and the work behind it.
 *
 * A badge on a listing says the asset was checked. This screen says how: the device Verysset leaves
 * inside the flat (air, temperature, humidity and location, ten years of life, its own battery), the
 * person who walks the asset (off plan: photographs the works and measures the progress; ready: the
 * rooms against the data handed over), and the record that comes out of it, anchored on chain.
 *
 * The developer sees, unit by unit, which assets carry the seal and which are still waiting, what
 * each verification costs, and asks for a visit without leaving the portal. Every money-shaped
 * figure comes from the price table in the API: this file prints what the table says.
 */

/** The four kinds of work Verysset does, in the words of the desk. */
const QUE_HACE = {
  dispositivo: 'The device goes in',
  avance_obra: 'A walk of the works',
  espacios: 'A walk of the rooms',
  reverificacion: 'Re-verification',
  // The price table speaks in the names of the work; the desk names the errand.
  visita_obra: 'A walk of the works',
  visita_espacios: 'A walk of the rooms',
};

/** The visit the desk asks for, and the row of the price table that pays for it. */
const TARIFA_DE = {
  dispositivo: 'dispositivo',
  avance_obra: 'visita_obra',
  espacios: 'visita_espacios',
  reverificacion: 'reverificacion',
};

/** '2026-11-24' → '24 Nov 2026'. A date in a table reads better than an ISO string. */
function fechaCorta(iso) {
  if (!iso) return '';
  const f = new Date(`${String(iso).slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(f.getTime()) ? String(iso)
    : f.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

const pctDe = (pb) => `${(Number(pb ?? 0) / 100).toFixed(1)} %`;

/** One row of the sealed book: the device, what it reads, and the seal with its transaction. */
function filaSellada(u) {
  const lectura = u.iot?.ultima_lectura;
  const dispositivo = u.iot
    ? `<code>${esc(u.iot.serie)}</code>
       <small>since ${esc(fechaCorta(u.iot.instalado_en))} · battery ${esc(String(u.iot.bateria_pct ?? ''))} %</small>
       <small>${lectura
        ? `air ${esc(String(lectura.aire_aqi ?? ''))} · ${esc(String(lectura.temperatura_c ?? ''))} °C · ${esc(String(lectura.humedad_pct ?? ''))} % RH`
        : 'no reading yet'}</small>`
    : '<span class="muted">no device on record</span>';
  const sello = u.sello
    ? `<span class="sello-celda">${selloVerysset('Verified by Verysset')}</span>
       <small class="alcance">${esc(u.sello.alcance ?? '')}${u.sello.valido_hasta ? ` · holds until ${esc(fechaCorta(u.sello.valido_hasta))}` : ''}</small>
       ${u.sello.tx ? `<small><code title="${esc(u.sello.tx)}">${esc(String(u.sello.tx).slice(0, 12))}…</code> ${esc(u.sello.red ?? '')}</small>` : ''}`
    : etiqueta('Without evidence');
  return `
    <tr>
      <td><b>${esc(tipoLabel(u.tipo))}${u.habitaciones ? ` · ${u.habitaciones} bed` : ''}</b>
        <small>${esc(u.proyecto)} · ${esc(u.estado_obra === 'off_plan' ? 'Off plan' : 'Ready')}</small></td>
      <td>${dispositivo}</td>
      <td>${sello}</td>
      <td><a class="btn ghost sm" href="#/unit/${esc(u.unidad_id)}">Open the report</a></td>
    </tr>`;
}

/** One row of the ones still waiting: what is missing, what it costs, and the button that asks. */
function filaEnEspera(u, tarifas) {
  const tipo = u.estado_obra === 'off_plan' ? 'avance_obra' : (u.iot ? 'espacios' : 'dispositivo');
  const tar = tarifas[TARIFA_DE[tipo]];
  const coste = tar?.precio_aed ?? money(0);
  const costeUsdt = tar?.precio_usdt ?? '';
  const calc = (concepto, trabajo, unitario) => `
    <button class="dev-calc-btn" type="button" data-calc="${esc(concepto)}" data-trabajo="${esc(trabajo)}"
      data-unitario="${esc(unitario)}">Volume calculator</button>`;
  const falta = u.visita
    ? `${etiqueta(u.visita.estado === 'agendada' ? 'Visit booked' : 'Visit asked', 'coin')}
       <small>${esc(QUE_HACE[u.visita.tipo] ?? u.visita.tipo)}${u.visita.fecha ? ` · ${esc(fechaCorta(u.visita.fecha))}` : ''}${u.visita.franja ? `, ${esc(u.visita.franja)}` : ''}${u.visita.tecnico ? ` · ${esc(u.visita.tecnico)}` : ''}</small>`
    : `${etiqueta(u.iot ? 'No visit yet' : 'No device, no visit')}
       <small>${u.iot ? 'The device is in; the walk of the rooms is what is missing.' : 'A device goes in first, then the visit.'}</small>`;
  const accion = u.visita
    ? `<button class="btn ghost sm" type="button" data-cancelar="${esc(u.visita.id)}">Withdraw</button>`
    : `<button class="btn green sm" type="button" data-agendar="${esc(u.unidad_id)}" data-tipo="${esc(tipo)}">Book a visit</button>`;
  return `
    <tr>
      <td><b>${esc(tipoLabel(u.tipo))}${u.habitaciones ? ` · ${u.habitaciones} bed` : ''}</b>
        <small>${esc(u.proyecto)} · ${esc(u.estado_obra === 'off_plan' ? 'Off plan' : 'Ready')}</small></td>
      <td>${falta}</td>
      <td class="num"><b>${esc(coste)}</b><small class="usd">${esc(costeUsdt)}</small>
        ${calc(TARIFA_DE[tipo], QUE_HACE[tipo] ?? tipo, `${coste} · ${costeUsdt} per unit`)}</td>
      <td>${accion}</td>
    </tr>`;
}

/** One row of the visits already on the way. */
function filaVisita(vis, filas) {
  const u = filas.find((f) => f.unidad_id === vis.unidad_id);
  const quien = u
    ? `${tipoLabel(u.tipo)}${u.habitaciones ? ` · ${u.habitaciones} bed` : ''} · ${u.proyecto}`
    : vis.proyecto;
  return `
    <tr>
      <td><b>${esc(vis.fecha ? fechaCorta(vis.fecha) : 'to be confirmed')}</b><small>${esc(vis.franja ?? '')} · ${esc(vis.estado)}</small></td>
      <td>${esc(quien)}</td>
      <td>${esc(QUE_HACE[vis.tipo] ?? vis.tipo)}${vis.tecnico ? `<small>${esc(vis.tecnico)}</small>` : ''}</td>
      <td class="num"><b>${esc(vis.coste_aed)}</b><small class="usd">${esc(vis.coste_usdt ?? '')}</small></td>
      <td><button class="btn ghost sm" type="button" data-cancelar="${esc(vis.id)}">Withdraw</button></td>
    </tr>`;
}

/**
 * One row of the price list. Every charge point carries its own calculator: the dev who is about to
 * ask for forty walks should be able to see what forty cost before asking, on the row he is reading.
 */
function filaTarifa(t) {
  const trabajo = QUE_HACE[t.concepto] ?? t.concepto;
  return `
    <tr>
      <td><b>${esc(trabajo)}</b></td>
      <td><small>${esc(t.incluye)}</small></td>
      <td class="num">${esc(String(t.sla_dias))}</td>
      <td class="num"><b>${esc(t.precio_aed)}</b><small class="usd">${esc(t.precio_usdt ?? '')}</small>
        <button class="dev-calc-btn" type="button" data-calc="${esc(t.concepto)}" data-trabajo="${esc(trabajo)}"
          data-unitario="${esc(`${t.precio_aed} · ${t.precio_usdt ?? ''} per unit · ${t.sla_dias} days`)}">Volume calculator</button></td>
    </tr>`;
}

/** The ladder in one line, for the note above the table: `5 to 19 units at 8 %, …`. */
function textoEscalera(descuentos) {
  if (!descuentos.length) return 'no volume steps are published';
  const primero = Number(descuentos[0].desde_unidades);
  const dicho = [];
  if (primero > 1) dicho.push(`one to ${primero - 1} units at the list price`);
  descuentos.forEach((d, i) => {
    const sig = descuentos[i + 1];
    const pct = Number(d.porcentaje ?? Number(d.descuento_pb) / 100);
    dicho.push(sig
      ? `${d.desde_unidades} to ${Number(sig.desde_unidades) - 1} units at ${pct} %`
      : `${d.desde_unidades} units and over at ${pct} %`);
  });
  return dicho.join(', ');
}

/** The ladder as a list, with the step in force marked. Built from the table, not from constants. */
function escaleraLi(descuentos, desdeActivo, topePb) {
  const filas = [];
  const primero = descuentos.length ? Number(descuentos[0].desde_unidades) : 0;
  if (primero > 1) filas.push({ rango: `1 to ${primero - 1} units`, pct: 0, desde: 0 });
  descuentos.forEach((d, i) => {
    const sig = descuentos[i + 1];
    filas.push({
      rango: sig ? `${d.desde_unidades} to ${Number(sig.desde_unidades) - 1} units` : `${d.desde_unidades} units and over`,
      pct: Number(d.porcentaje ?? Number(d.descuento_pb) / 100),
      desde: Number(d.desde_unidades),
    });
  });
  return filas.map((f) => {
    const tope = topePb > 0 && Math.round(f.pct * 100) === topePb;
    return `
      <li${f.desde === desdeActivo ? ' class="activo"' : ''}${tope ? ' data-tope="1"' : ''}>
        <span>${esc(f.rango)}</span>
        <b>${f.pct ? `−${esc(String(f.pct))} %` : 'list price'}${tope ? ' · ceiling' : ''}</b>
      </li>`;
  }).join('');
}

/**
 * The calculator, one pop-up shared by every charge point.
 *
 * It computes nothing: it asks the API what the order costs and prints the answer, so the number a
 * developer reads here is the number the price list and the ladder give. The ceiling of 30 % is not
 * written here either — it comes from the ladder in the database.
 */
function bloqueCalculadora(v) {
  const tope = (v.descuento_tope_pb ?? 0) / 100;
  const atajos = (v.descuentos ?? []).map((d) => Number(d.desde_unidades));
  return `
    <dialog class="dev-modal" id="dev-calc">
      <div class="dev-modal-caja">
        <header class="dev-modal-cab">
          <div>
            <span class="dev-modal-kicker">Volume calculator</span>
            <h4 id="dev-calc-titulo">—</h4>
            <small class="muted" id="dev-calc-unitario"></small>
          </div>
          <button class="dev-modal-x" type="button" data-cerrar aria-label="Close">×</button>
        </header>
        <div class="dev-modal-cuerpo">
          <div class="dev-calc-pedido">
            <label for="dev-calc-unidades">Units to verify</label>
            <div class="dev-calc-suma">
              <button type="button" data-paso="-1" aria-label="One fewer">−</button>
              <input id="dev-calc-unidades" type="number" min="1" max="5000" step="1" value="20" inputmode="numeric">
              <button type="button" data-paso="1" aria-label="One more">+</button>
            </div>
          </div>
          <div class="dev-calc-atajos">
            ${atajos.map((n) => `<button type="button" class="dev-calc-chip" data-unidades="${esc(String(n))}">${esc(String(n))}</button>`).join('')}
            <span class="muted">steps of the ladder</span>
          </div>
          <ul class="dev-escalera" id="dev-calc-escalera"></ul>
          <div class="dev-calc-totales" id="dev-calc-totales"></div>
          <p class="dev-calc-siguiente" id="dev-calc-siguiente"></p>
        </div>
        <footer class="dev-modal-pie">
          <p class="note">Read from the Verysset price table and its ladder. Nothing is booked and no money
            moves here: the calculator answers what an order of this size would cost.</p>
          <button class="btn ghost" type="button" data-cerrar>Close</button>
        </footer>
      </div>
    </dialog>`;
}

export async function viewDevVerification() {
  const d = await conDatos('#/dev/verification', (x) => {
    const v = x.verysset;
    const suyas = x.unidades.unidades ?? [];
    const conBadge = suyas.filter((u) => u.anuncio?.badge_alcance);

    // Without the Verysset desk the screen still states the seal it can read from the listing, and
    // says plainly that the price list did not arrive instead of printing a zero that looks like one.
    if (!v) {
      return `
        ${avisosDeCabecera(x.yo)}
        <section class="mod">
          <header>${ico('sello', 15)}<h4>Verysset, the hand that verifies</h4></header>
          <p class="msg err">The price list and the devices did not arrive from the API. What is shown
            below is the seal written on each listing; the rest of the desk is not readable right now.</p>
          <p class="note"><b>${conBadge.length} of ${suyas.length}</b> units carry Verysset's evidence.</p>
        </section>`;
    }

    const r = v.resumen ?? {};
    const filas = v.unidades ?? [];
    const tarifas = Object.fromEntries((v.tarifas ?? []).map((t) => [t.concepto, t]));
    const selladas = filas.filter((u) => u.estado_verificacion === 'verificada');
    const enMarcha = filas.filter((u) => u.estado_verificacion === 'en_curso');
    const pendientes = filas.filter((u) => u.estado_verificacion === 'pendiente');
    const esperando = [...enMarcha, ...pendientes];
    const hoy = new Date().toISOString().slice(0, 10);
    const visitas = v.visitas ?? [];

    const cuerpoSelladas = selladas.length
      ? selladas.map(filaSellada).join('')
      : '<tr><td colspan="4" class="note">No unit carries the seal yet.</td></tr>';
    const cuerpoEspera = esperando.length
      ? esperando.map((u) => filaEnEspera(u, tarifas)).join('')
      : '<tr><td colspan="4" class="note">Every unit in the book carries the seal.</td></tr>';
    const sinSello = esperando.length;
    const cuerpoTarifas = (v.tarifas ?? []).map(filaTarifa).join('');
    const cuerpoVisitas = visitas.map((vis) => filaVisita(vis, filas)).join('');

    const listaUnidades = filas.filter((u) => u.estado_verificacion !== 'verificada').map((u) =>
      `<option value="${esc(u.unidad_id)}">${esc(tipoLabel(u.tipo))}${u.habitaciones ? ` · ${u.habitaciones} bed` : ''} · ${esc(u.proyecto)}</option>`).join('');
    const listaSelladas = selladas.map((u) =>
      `<option value="${esc(u.unidad_id)}">${esc(tipoLabel(u.tipo))}${u.habitaciones ? ` · ${u.habitaciones} bed` : ''} · ${esc(u.proyecto)} (re-verification)</option>`).join('');

    const bloqueVisitas = visitas.length
      ? `<h5 class="dev-sub">Visits on the way</h5>
         ${tabla([['Day', ''], ['Unit', ''], ['What', ''], ['Price', 'num'], ['', '']], cuerpoVisitas)}`
      : '';

    return `
      ${avisosDeCabecera(x.yo)}
      <section class="mod destacados">
        ${destacado(`${r.verificadas ?? 0} of ${r.unidades ?? 0}`, 'Sealed by Verysset')}
        ${destacado(r.con_dispositivo ?? 0, 'Devices inside the flats')}
        ${destacado(pctDe(r.cobertura_pb), 'Coverage of the book')}
        ${destacado(r.coste_unidad_aed ?? money(0), 'Per verification', true, r.coste_unidad_usdt ?? '')}
      </section>

      <section class="mod">
        <header>${ico('sello', 15)}<h4>How an asset is verified</h4>
          <span class="muted">Verysset verifies ${conBadge.length} of ${suyas.length}</span></header>
        <p class="note"><b>Verysset is not the platform and it is not the seller.</b> It is the hand that
          checks the asset and signs what it saw. Three things happen, in this order, and the seal is
          worth what those three are worth.</p>
        <div class="dev-tres">
          <div>
            <b>1 · The device goes in</b>
            <span>Verysset installs a sensor inside the apartment. It measures <b>air, temperature,
              humidity</b> and <b>where the asset is</b>, it lives <b>ten years</b> on its own battery,
              and it reports by itself: the reading is the device's, not a form's. That is what makes
              the data of the asset precise and current instead of a photograph from the day of the sale.</span>
          </div>
          <div>
            <b>2 · A person walks the asset</b>
            <span><b>Off plan:</b> a person goes to the site, photographs the construction as it stands
              and measures how far the building has got, so the progress is a walk and not a promise.
              <b>Ready:</b> the same walk matches each room against the data the developer handed over:
              what the visuals show is what is there.</span>
          </div>
          <div>
            <b>3 · The record is anchored</b>
            <span>What the visit found is signed and written to chain: hash, network and transaction.
              The badge states <b>what was checked</b> and <b>until when it holds</b>. It is evidence of
              a check, not an unconditional guarantee, and this portal only reads it.</span>
          </div>
        </div>
        <p class="note">Devices report on their own; the in-person visit is what proves the rest. A unit
          with a device and no visit is measured, not verified, and the seal says so.</p>
      </section>

      <div class="dev-dos">
        ${tarjetaGrafica({ titulo: 'Devices in the flats', icono: 'pulso', id: 'dev-grafica-iot',
          nota: `The base, month by month: every device already installed stays counted. Last three months against the three before: ${pctDe(r.crecimiento_pb)}.` })}
        ${tarjetaGrafica({ titulo: 'Where the book stands', icono: 'permiso', id: 'dev-grafica-cobertura',
          leyenda: leyendaDe([['Sealed', r.verificadas ?? 0, COLORES.publicado],
            ['In progress', r.en_curso ?? 0, COLORES.revision],
            ['Waiting', r.pendientes ?? 0, COLORES.sinAnuncio]]) })}
      </div>

      <section class="mod">
        <header>${ico('sello', 15)}<h4>Sealed by Verysset</h4>
          <span class="muted">${selladas.length} ${selladas.length === 1 ? 'unit' : 'units'} ·
            ${r.anclados ?? 0} anchored on chain</span></header>
        <p class="note">One button per property: the seal opens the report it was issued with, what was
          checked, and the transaction that holds it.</p>
        ${tabla([['Unit', ''], ['Device and what it reads', ''], ['Seal', ''], ['', '']], cuerpoSelladas)}
      </section>

      <section class="mod">
        <header>${ico('permiso', 15)}<h4>Waiting for Verysset</h4>
          <span class="muted">${esperando.length} of ${filas.length} left</span></header>
        <p class="note">A unit without a seal is not published as verified: it is published, and the
          badge is missing. Here are the ones missing it, what is left to do and what a visit costs.</p>
        ${tabla([['Unit', ''], ['What is missing', ''], ['Cost', 'num'], ['', '']], cuerpoEspera)}
      </section>

      <section class="mod" id="dev-visita">
        <header>${ico('pin', 15)}<h4>Book a visit</h4>
          <span class="muted">Verysset staff · you choose the day, it confirms the person</span></header>
        <p class="note">A visit is a person from Verysset at the asset, on the day you ask for. The price
          comes from the table below and is what Verysset charges for that work; nothing is charged on
          this screen and no money moves here.</p>
        <form class="dev-form" id="dev-visita-form">
          <div class="dev-form-2">
            <label>The unit
              <select name="unidad_id" required>
                <option value="">Pick a unit</option>
                ${listaUnidades}
                ${listaSelladas}
              </select></label>
            <label>What for
              <select name="tipo" required>
                <option value="dispositivo">The device goes in</option>
                <option value="avance_obra">A walk of the works (off plan)</option>
                <option value="espacios">A walk of the rooms (ready)</option>
                <option value="reverificacion">Re-verification of an existing seal</option>
              </select></label>
            <label>The day <input name="fecha" type="date" min="${hoy}" required></label>
            <label>When
              <select name="franja">
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
              </select></label>
          </div>
          <label>For the person who comes
            <input name="nota" maxlength="500" placeholder="Access, who opens, what has to be photographed"></label>
          <div class="dev-form-pie">
            <span class="dev-form-coste" id="dev-visita-coste">Price on the table below</span>
            <button class="btn green" type="submit">Ask for the visit</button>
          </div>
          <p class="msg ok" id="dev-visita-ok" hidden></p>
          <p class="msg err" id="dev-visita-err" hidden></p>
        </form>
        ${bloqueVisitas}
      </section>

      <section class="mod">
        <header>${ico('etiqueta', 15)}<h4>What a verification costs</h4>
          <span class="muted">from the Verysset price table</span></header>
        <p class="note">Charged per visit and per device, not a percentage of the price of the asset: a
          cheap flat and an expensive one cost the same to check. The price list is data, so a change
          in it is a row and not a release.</p>
        <p class="note">Every amount is stated twice, in dirhams and in USDT at the peg
          (${esc(String(v.tipos_cambio?.aed_por_usdt ?? ''))} AED per USDT): the buyer settles in crypto,
          so the cost of the seal is written in the money it will be paid in. And because a developer
          that verifies a building does not pay the price of one flat, each charge point carries its own
          <b>volume calculator</b> that reads the same ladder: ${esc(textoEscalera(v.descuentos ?? []))}.
          Nothing goes above <b>${esc(String((v.descuento_tope_pb ?? 0) / 100))} %</b> off, and the table
          refuses a row that tries.</p>
        ${tabla([['Work', ''], ['What it includes', ''], ['Days', 'num'], ['Price', 'num']], cuerpoTarifas +
          `<tr><td><b>One ready unit, from zero</b></td>
             <td><small>The device plus the walk of the rooms, which is what a ready unit needs to carry the seal.</small></td>
             <td class="num"></td><td class="num"><b>${esc(r.coste_unidad_aed ?? money(0))}</b>
               <small class="usd">${esc(r.coste_unidad_usdt ?? '')}</small>
               <button class="dev-calc-btn" type="button" data-calc="unidad_lista" data-trabajo="One ready unit, from zero"
                 data-unitario="${esc(`${r.coste_unidad_aed ?? ''} · ${r.coste_unidad_usdt ?? ''} per unit`)}">Volume calculator</button></td></tr>
           <tr><td><b>What is still owed</b></td>
             <td><small>${esc(String(sinSello))} ${sinSello === 1 ? 'unit' : 'units'} without the seal, at that price today.</small></td>
             <td class="num"></td><td class="num"><b>${esc(r.coste_pendiente_aed ?? money(0))}</b>
               <small class="usd">${esc(r.coste_pendiente_usdt ?? '')}</small></td></tr>`)}
      </section>

      ${bloqueCalculadora(v)}`;
  });

  if (!d || !d.verysset) return;
  const v = d.verysset;
  const raiz = view();
  const form = raiz.querySelector('#dev-visita-form');
  const coste = raiz.querySelector('#dev-visita-coste');
  const ok = raiz.querySelector('#dev-visita-ok');
  const err = raiz.querySelector('#dev-visita-err');
  const precio = Object.fromEntries((v.tarifas ?? []).map((t) => [t.concepto,
    t.precio_usdt ? `${t.precio_aed} · ${t.precio_usdt}` : t.precio_aed]));

  const decir = (texto) => {
    if (coste) coste.textContent = `This visit: ${texto}`;
  };
  const tipoSel = form?.querySelector('select[name="tipo"]');
  tipoSel?.addEventListener('change', () => decir(precio[tipoSel.value] ?? 'price on the table'));
  if (tipoSel && precio[tipoSel.value]) decir(precio[tipoSel.value]);

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (ok) ok.hidden = true;
    if (err) err.hidden = true;
    const datos = Object.fromEntries(new FormData(form).entries());
    if (!datos.unidad_id) {
      if (err) { err.textContent = 'Pick the unit the visit is for.'; err.hidden = false; }
      return;
    }
    const boton = form.querySelector('button[type="submit"]');
    if (boton) { boton.disabled = true; boton.textContent = 'Asking…'; }
    try {
      const r = await api.devVisita({
        unidad_id: datos.unidad_id,
        tipo: datos.tipo,
        fecha: datos.fecha || undefined,
        franja: datos.franja || undefined,
        nota: datos.nota || undefined,
      });
      DATOS = null;
      await viewDevVerification();
      const nuevo = view().querySelector('#dev-visita');
      const msg = nuevo?.querySelector('#dev-visita-ok');
      if (msg) {
        msg.textContent = `Asked. ${r.coste_aed}${r.coste_usdt ? ` · ${r.coste_usdt}` : ''} for the visit; Verysset confirms the day and the person.`;
        msg.hidden = false;
      }
      nuevo?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e2) {
      if (boton) { boton.disabled = false; boton.textContent = 'Ask for the visit'; }
      if (err) { err.textContent = e2?.message ?? 'The visit could not be asked for.'; err.hidden = false; }
    }
  });

  // One button per row: it fills the form with the unit it belongs to and takes the person there.
  raiz.querySelectorAll('[data-agendar]').forEach((b) => b.addEventListener('click', () => {
    const sel = form?.querySelector('select[name="unidad_id"]');
    if (sel) sel.value = b.dataset.agendar;
    if (tipoSel && b.dataset.tipo) {
      tipoSel.value = b.dataset.tipo;
      decir(precio[b.dataset.tipo] ?? 'price on the table');
    }
    raiz.querySelector('#dev-visita')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    form?.querySelector('input[name="fecha"]')?.focus();
  }));

  raiz.querySelectorAll('[data-cancelar]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('Withdraw this visit?')) return;
    try {
      await api.devVisitaCancelar(b.dataset.cancelar);
      DATOS = null;
      await viewDevVerification();
    } catch (e2) {
      if (err) { err.textContent = e2?.message ?? 'The visit could not be withdrawn.'; err.hidden = false; }
    }
  }));

  // ---- The volume calculator: one pop-up, opened from any charge point on the screen -----------
  const modal = raiz.querySelector('#dev-calc');
  const calcUnidades = raiz.querySelector('#dev-calc-unidades');
  const calcEscalera = raiz.querySelector('#dev-calc-escalera');
  const calcTotales = raiz.querySelector('#dev-calc-totales');
  const calcSiguiente = raiz.querySelector('#dev-calc-siguiente');
  const calcTitulo = raiz.querySelector('#dev-calc-titulo');
  const calcUnitario = raiz.querySelector('#dev-calc-unitario');
  const escalera = v.descuentos ?? [];
  const topePb = Number(v.descuento_tope_pb ?? 0);
  let calcConcepto = null;
  let calcPidio = 0;
  let calcTimer = null;

  // Below the first step there is no discount to show, and a line of zeros is not a discount.
  const lineas = (q) => `
    <div class="dev-calc-linea"><span>${esc(String(q.unidades))} × ${esc(q.precio_unitario_aed)}</span>
      <b>${esc(q.bruto_aed)}<small>${esc(q.bruto_usdt)}</small></b></div>
    ${Number(q.descuento_pb) === 0 ? `<p class="dev-calc-sin">List price: the ladder starts at
      ${esc(String((escalera[0]?.desde_unidades ?? 0)))} units.</p>` : `<div class="dev-calc-linea menos"><span>Volume discount ${esc(String(q.descuento_porcentaje))} %</span>
      <b>−${esc(q.descuento_aed)}<small>−${esc(q.descuento_usdt)}</small></b></div>`}
    <div class="dev-calc-linea total"><span>You pay</span>
      <b>${esc(q.total_aed)}<small>${esc(q.total_usdt)}</small></b></div>
    <div class="dev-calc-linea"><span>Per unit</span>
      <b>${esc(q.por_unidad_aed)}<small>${esc(q.por_unidad_usdt)}</small></b></div>`;

  const siguienteTexto = (q) => {
    const s = q.siguiente;
    if (!s) {
      return `This is the top of the ladder: <b>${esc(String(q.descuento_porcentaje))} %</b> off, the ceiling.`;
    }
    return `<b>${esc(String(s.faltan))} more ${s.faltan === 1 ? 'unit' : 'units'}</b> and the step becomes
      <b>${esc(String(s.porcentaje))} %</b>: the same order would be ${esc(s.total_aed)}
      (${esc(s.total_usdt)}), ${esc(s.ahorro_extra_aed)} less.`;
  };

  const cotizar = async () => {
    if (!calcConcepto || !calcUnidades) return;
    const unidades = Math.max(1, Math.min(5000, Math.trunc(Number(calcUnidades.value) || 1)));
    if (String(unidades) !== calcUnidades.value) calcUnidades.value = String(unidades);
    const pedido = ++calcPidio;
    try {
      const q = await api.devCotizacion(calcConcepto, unidades);
      if (pedido !== calcPidio) return; // an older answer arriving late must not overwrite a newer one
      if (calcEscalera) calcEscalera.innerHTML = escaleraLi(escalera, q.tramo?.desde_unidades ?? 0, topePb);
      if (calcTotales) calcTotales.innerHTML = lineas(q);
      if (calcSiguiente) calcSiguiente.innerHTML = siguienteTexto(q);
    } catch (e2) {
      if (pedido !== calcPidio) return;
      if (calcTotales) {
        calcTotales.innerHTML = `<p class="msg err">${esc(e2?.message ?? 'The quote did not arrive.')}</p>`;
      }
    }
  };

  const abrirCalculadora = (concepto, trabajo, unitario) => {
    if (!modal) return;
    calcConcepto = concepto;
    if (calcTitulo) calcTitulo.textContent = trabajo;
    if (calcUnitario) calcUnitario.textContent = unitario;
    if (calcUnidades) calcUnidades.value = '20';
    if (calcEscalera) calcEscalera.innerHTML = escaleraLi(escalera, 0, topePb);
    if (calcSiguiente) calcSiguiente.textContent = '';
    modal.showModal();
    cotizar();
    setTimeout(() => calcUnidades?.focus(), 40);
  };

  raiz.querySelectorAll('[data-calc]').forEach((b) => b.addEventListener('click', () => {
    abrirCalculadora(b.dataset.calc, b.dataset.trabajo ?? '', b.dataset.unitario ?? '');
  }));
  modal?.querySelectorAll('[data-cerrar]').forEach((b) => b.addEventListener('click', () => modal.close()));
  modal?.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });
  modal?.querySelectorAll('[data-paso]').forEach((b) => b.addEventListener('click', () => {
    if (!calcUnidades) return;
    const ahora = Math.trunc(Number(calcUnidades.value) || 1);
    calcUnidades.value = String(Math.max(1, Math.min(5000, ahora + Number(b.dataset.paso))));
    cotizar();
  }));
  modal?.querySelectorAll('[data-unidades]').forEach((b) => b.addEventListener('click', () => {
    if (!calcUnidades) return;
    calcUnidades.value = b.dataset.unidades ?? '1';
    cotizar();
  }));
  calcUnidades?.addEventListener('input', () => {
    if (calcTimer) clearTimeout(calcTimer);
    calcTimer = setTimeout(cotizar, 260);
  });

}

/* ---------------------------------------------------------------- Sales */

export async function viewDevSales() {
  await conDatos('#/dev/sales', (x) => {
    const resumen = x.ventas.resumen ?? {};
    const todas = (x.ventas.ventas ?? []).map((v) => ({
      ...v, precio_num: Number(String(v.precio_aed ?? '').replace(/[^0-9.]/g, '')) || 0,
    }));
    return `
      ${avisosDeCabecera(x.yo)}
      <section class="mod destacados">
        ${destacado(resumen.importe_aed ?? money(0), 'Sold', true)}
        ${destacado(resumen.cobrado_aed ?? money(0), 'Collected', true)}
        ${destacado(Number(resumen.pendiente_cobro ?? 0), 'Awaiting the bank')}
        ${destacado(todas.length, 'Sales on the book')}
      </section>
      <div class="dev-dos dev-dos-c">
        ${tarjetaGrafica({ titulo: 'Sales, last twelve months', icono: 'avance', id: 'dev-grafica-ventas',
          alto: 200, nota: 'Contract prices of what was reserved each month, in dirhams.' })}
      </div>
      <section class="mod">
        <header>${ico('trato', 15)}<h4>Sales</h4></header>
        <p class="note">The money is stated as pending until the dirhams have reached your account.
          What the buyer paid in fees, and their identity check, are not part of this screen.</p>
        ${barraHerramientas({ sitio: 'Unit, project or state',
          orden: [['nombre', 'Unit A–Z'], ['precio_desc', 'Price ↓'], ['estado', 'State']] })}
        <div id="dev-filas-caja"></div>
      </section>`;
  });

  const todas = (DATOS.ventas.ventas ?? []).map((v) => ({
    ...v, precio_num: Number(String(v.precio_aed ?? '').replace(/[^0-9.]/g, '')) || 0,
  }));
  const caja = view().querySelector('#dev-filas-caja');
  herramientas(view().querySelector('.dev-main'), {
    datos: todas,
    estado: (v) => v.estado,
    texto: (v) => `${tipoLabel(v.unidad?.tipo)} ${v.proyecto ?? ''} ${VENTA[v.estado] ?? v.estado} ${v.cobro?.canal ?? ''}`,
    pintar: (filas) => {
      caja.innerHTML = tabla(
        [['Unit', ''], ['State', ''], ['Channel', ''], ['Contract price', 'num'], ['Collected', 'num']],
        filas.length ? filas.map((v) => `
          <tr data-ir="#/dev/sale/${esc(v.intencion_id)}">
            <td><b>${esc(tipoLabel(v.unidad?.tipo))}${v.unidad?.habitaciones ? ` · ${v.unidad.habitaciones} bed` : ''}</b>
              <small>${esc(v.proyecto ?? '')}${v.estado_registro === 'registered' ? ' · registered with the DLD' : ''}</small></td>
            <td>${tagEstado(v.estado, VENTA, ['business_completion_approved', 'settled'], ['manual_review', 'compliance_hold'])}</td>
            <td>${esc(CANAL[v.cobro?.canal] ?? v.cobro?.canal ?? ', ')}</td>
            <td class="num">${esc(v.precio_aed)}</td>
            <td class="num">${esc(v.cobro?.aed_liquidado ?? ', ')}</td>
            <td class="abrir">${ico('derecha', 15)}</td>
          </tr>`).join('') : '<tr><td colspan="6" class="note">Nothing matches those tools.</td></tr>');
    },
    csv: (filas) => [
      ['unit', 'project', 'state', 'channel', 'contract_price', 'aed_settled', 'your_share', 'registered'],
      ...filas.map((v) => [tipoLabel(v.unidad?.tipo), v.proyecto ?? '', VENTA[v.estado] ?? v.estado,
        v.cobro?.canal ?? '', v.precio_aed ?? '', v.cobro?.aed_liquidado ?? '', v.cobro?.neto_aed ?? '',
        v.estado_registro ?? '']),
    ],
  });
}

/* ---------------------------------------------------------------- Collections */

export async function viewDevCollections() {
  await conDatos('#/dev/collections', (x) => {
    const ventas = x.ventas.ventas ?? [];
    const resumen = x.ventas.resumen ?? {};
    const cobradas = ventas.filter((v) => v.cobro?.aed_liquidado);
    const porBanco = {};
    for (const v of cobradas) {
      const k = v.cobro?.banco ?? ', ';
      porBanco[k] = (porBanco[k] ?? 0) + (Number(String(v.cobro?.aed_liquidado ?? '').replace(/[^0-9.]/g, '')) || 0);
    }
    return `
      ${avisosDeCabecera(x.yo)}
      <section class="mod destacados">
        ${destacado(resumen.cobrado_aed ?? money(0), 'In your account', true)}
        ${destacado(Number(resumen.pendiente_cobro ?? 0), 'Awaiting the bank')}
        ${destacado(cobradas.length, 'Collections recorded')}
        ${destacado(Object.keys(porBanco).join(' · ') || ', ', 'Banks')}
      </section>
      <div class="dev-dos">
        ${tarjetaGrafica({ titulo: 'Where the money is', icono: 'banco', id: 'dev-grafica-cobros',
          leyenda: leyendaDe([
            ['In your account', Number(String(resumen.cobrado_aed ?? '').replace(/[^0-9.]/g, '')) || 0, COLORES.publicado],
            ['Awaiting the bank', Number(String(resumen.importe_aed ?? '').replace(/[^0-9.]/g, '')) -
              Number(String(resumen.cobrado_aed ?? '').replace(/[^0-9.]/g, '')) || 0, COLORES.revision]]) })}
        ${tarjetaGrafica({ titulo: 'What each bank brought', icono: 'obra', id: 'dev-grafica-bancos',
          nota: 'The dirhams that have already reached an account, by bank.' })}
      </div>
      <section class="mod">
        <header>${ico('banco', 15)}<h4>Collections</h4></header>
        <p class="note">The dirhams arrive through the licensed off-ramp: the OTC converts the digital assets
          and the bank credits your account. Your share is frozen only when it has arrived, before
          that there is nothing to promise, and nothing here is a receipt.</p>
        <div class="dev-tabla-caja">
          <table class="dev-tabla">
            <thead><tr><th>Sale</th><th>Bank</th><th>Conversion</th><th class="num">AED settled</th><th class="num">Your share</th></tr></thead>
            <tbody>
              ${cobradas.length ? cobradas.map((v) => `
                <tr data-ir="#/dev/sale/${esc(v.intencion_id)}">
                  <td><b>${esc(tipoLabel(v.unidad?.tipo))}</b><small>${esc(v.proyecto ?? '')}</small></td>
                  <td>${esc(v.cobro?.banco ?? ', ')}</td>
                  <td>${v.cobro?.referencia ? `<code>${esc(String(v.cobro.referencia).slice(0, 16))}…</code>` : '<span class="muted">, </span>'}</td>
                  <td class="num">${esc(v.cobro?.aed_liquidado ?? ', ')}</td>
                  <td class="num">${esc(v.cobro?.neto_aed ?? ', ')}</td>
                  <td class="abrir">${ico('derecha', 15)}</td>
                </tr>`).join('') : '<tr><td colspan="6" class="note">Nothing collected yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>`;
  });
}

/* ---------------------------------------------------------------- lo que no es de este portal */

/**
 * The one door of «who sells for you» that is not the developer's: the broker. Brokers do not sit on
 * the developer's book — they sit under an agency, and the agency designates them in its own portal.
 * The address stays alive so a bookmark answers with this gate instead of a desk nobody here can
 * work; the panel of agencies, the channels and the deal with the principal agency are one click
 * away, and those the developer does keep.
 */
export async function viewDevPuertaAgencia() {
  await conDatos('#/dev/agencies', () => `
    <section class="mod">
      <header>${ico('grupo', 15)}<h4>Brokers are the agency's to designate</h4></header>
      <p class="note"><b>The developer sells; the agency designates.</b> A broker never sits on the
        developer's book — he sits under an agency and carries its licence, and the agency decides who
        joins and which code each one gets, in its own portal. That is why this portal has no brokers
        of its own.</p>
      <p class="note">What is yours is beside it: the <a href="#/dev/agencies">panel of agencies</a>
        and what each one brings — with the deal it runs on, its fee and its toll, as a row of that
        panel — and <a href="#/dev/channels">what every channel costs you</a>. What the developer sees of a
        broker is what a sale already tells him: open a sale and the channel opens that profile — the
        code, where he publishes, his audience, his identity check. What he is paid stays out of it;
        the reparto is BlockEstate's ledger, not the developer's.</p>
      <p class="note"><a href="#/dev/agencies">Go to the agencies</a> · <a href="#/dev/sales">the sales</a> · <a href="#/dev">back to the overview</a></p>
    </section>`, '', 'Agencies');
}

/* ---------------------------------------------------------------- Brokers */

/**
 * Unrouted on purpose: the developer does not designate brokers — the agency does, in its own
 * portal. The address `#/dev/brokers` answers with the gate in `viewDevPuertaAgencia`; this markup
 * stays beside the desk it belongs to rather than being deleted and rewritten for the agency.
 */
export async function viewDevBrokers() {
  await conDatos('#/dev/brokers', (x) => {
    const codigos = x.codigos.codigos ?? [];
    // The developer designates brokers; the channel that LNRE approves, the content creator, is not
    // the developer's to hand out.
    const canales = [['broker', 'Broker'], ['desarrollador', 'Own sales']];
    if (x.codigos.permitido === false) {
      return `
        ${avisosDeCabecera(x.yo)}
        <section class="mod">
          <header>${ico('grupo', 15)}<h4>Brokers</h4></header>
          <p class="note">Designating brokers is yours. This session cannot read them, ${esc(x.codigos.motivo || 'the API answers 403')}, so the desk will not pretend.</p>
        </section>`;
    }
    return `
      ${avisosDeCabecera(x.yo)}
      <section class="mod">
        <header>${ico('grupo', 15)}<h4>Brokers</h4>
          <span class="muted">${codigos.length} code${codigos.length === 1 ? '' : 's'}</span></header>
        <p class="note"><b>You designate the brokers, and the code comes out of the platform</b>, no
          one types it. The code is what says who brought the buyer, and it is how the sale is
          attributed; it does not decide the commission (the fee table does), and no payment is
          released before that person's identity is checked. A buyer who arrives <b>without</b> a
          code still closes: what the broker would have kept stays with the platform and LNRE.</p>
        <p class="note">A <b>content creator</b> is a different door: LNRE is the one who approves
          them. You can turn one down for your own properties, but you do not issue that code.</p>
        ${barraHerramientas({ sitio: 'Code, name or channel' })}
        <div id="dev-filas-caja"></div>
      </section>

      <section class="mod">
        <header>${ico('pluma', 15)}<h4>Designate a broker</h4></header>
        <form class="dev-form" id="dev-nuevo-codigo">
          <div class="dev-form-2">
            <label>Broker or desk <input name="nombre" required placeholder="Alpha Realty"></label>
            <label>Channel
              <select name="canal" required>
                ${canales.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}
              </select></label>
            <label>WhatsApp <input name="whatsapp" placeholder="+971 50 000 0000"></label>
            <label>Telegram <input name="telegram" placeholder="alias"></label>
            <label>Email <input name="correo" type="email" placeholder="desk@example.ae"></label>
          </div>
          <label class="dev-ancho">Who answers
            <input name="titulo" maxlength="60" placeholder="Sales desk · Downtown Dubai"></label>
          <label class="dev-ancho">Face
            <span class="dev-archivo"><input type="file" name="foto" accept="image/jpeg,image/png" class="solo-lector" data-archivo="foto"><span class="btn-archivo" role="button" tabindex="0" data-abre="foto">Choose files</span><span class="archivo-dicho" data-dice="foto">No file chosen</span></span>
            <span class="note">JPEG or PNG, up to 4 MiB. It is the face the buyer sees when the code
              puts them in touch, without it they see the monogram of the name instead.</span></label>
          <div class="dev-vista" id="dev-vista-foto" hidden></div>
          <div class="dev-form-pie">
            <button class="btn green" type="submit">${ico('llave', 15)} Designate the broker</button>
            <span class="note">The code is made from the name, and if that one is taken the platform
              takes the next number. One door per channel: whatever is left empty stays closed.</span>
          </div>
          ${respuestaForm('dev-broker')}
        </form>
      </section>`;
  });

  const caja = view().querySelector('#dev-filas-caja');
  // A desk that answered with the note about the permission has no table to paint: it stops here.
  if (!caja) return;
  const codigos = (DATOS.codigos.codigos ?? []).map((c) => ({ ...c, precio_num: 0 }));
  herramientas(view().querySelector('.dev-main'), {
    datos: codigos,
    texto: (c) => `${c.codigo} ${c.nombre} ${CANAL[c.canal] ?? c.canal} ${c.correo ?? ''}`,
    pintar: (filas) => {
      caja.innerHTML = tabla(
        [['Code', ''], ['Name', ''], ['Channel', ''], ['Contact', ''], ['Who answers', '']],
        filas.length ? filas.map((c) => `
          <tr>
            <td><code>${esc(c.codigo)}</code></td>
            <td><b>${esc(c.nombre)}</b></td>
            <td>${etiqueta(CANAL[c.canal] ?? c.canal)}</td>
            <td><small>${[c.whatsapp, c.telegram, c.correo].filter(Boolean).map(esc).join(' · ') || ', '}</small></td>
            <td><small>${esc(c.titulo ?? ', ')}</small></td>
            <td class="abrir"></td>
          </tr>`).join('') : '<tr><td colspan="6" class="note">No code issued yet.</td></tr>');
    },
    csv: (filas) => [
      ['code', 'name', 'channel', 'whatsapp', 'telegram', 'email', 'who_answers'],
      ...filas.map((c) => [c.codigo, c.nombre, CANAL[c.canal] ?? c.canal, c.whatsapp ?? '',
        c.telegram ?? '', c.correo ?? '', c.titulo ?? '']),
    ],
  });

  const f = view().querySelector('#dev-nuevo-codigo');
  // The chosen face, shown before it is sent: an upload that cannot be seen is a guess.
  const entradaFoto = f.querySelector('input[name="foto"]');
  const vista = view().querySelector('#dev-vista-foto');
  entradaFoto.addEventListener('change', () => {
    const archivo = entradaFoto.files?.[0];
    if (!archivo) { vista.hidden = true; return; }
    vista.hidden = false;
    vista.innerHTML = `<img alt="" src="${URL.createObjectURL(archivo)}">
      <span>${esc(archivo.name)} · ${Math.round(archivo.size / 1024)} KB</span>`;
  });

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cuerpo = Object.fromEntries(new FormData(f));
    for (const k of ['whatsapp', 'telegram', 'correo', 'titulo']) if (!cuerpo[k]) delete cuerpo[k];
    delete cuerpo.foto;
    try {
      const archivo = entradaFoto.files?.[0];
      if (archivo) {
        const subida = await api.subirImagen(archivo);
        cuerpo.foto = subida.url;
      }
      const alta = await api.devReferralCreate(cuerpo);
      DATOS = null;
      diRespuesta('dev-broker', true,
        `${esc(cuerpo.nombre)} designated. Their code is <b>${esc(alta?.codigo ?? '')}</b>, give it to them as it is.`);
      setTimeout(() => viewDevBrokers(), 900);
    } catch (err) {
      diRespuesta('dev-broker', false, err);
    }
  });
}

/* ---------------------------------------------------------------- La agencia */

/**
 * Unrouted on purpose: the deal with the agency — what it keeps, what the developer keeps, its fee and
 * its toll — is a row of the panel of agencies, and a screen of its own made the same numbers look
 * like two different things. `#/dev/agency` sends the reader to the panel.
 */
export async function viewDevAgency() {
  await conDatos('#/dev/agency', (x) => {
    const ventas = x.ventas.ventas ?? [];
    const conCanal = ventas.filter((v) => v.cobro?.canal && v.cobro.canal !== 'directo');
    const porCanal = {};
    for (const v of conCanal) {
      const k = v.cobro.canal;
      porCanal[k] = (porCanal[k] ?? 0) + filsDe(v);
    }
    const filas = Object.entries(porCanal).map(([canal, valor]) => `
      <tr>
        <td><b>${esc(CANAL[canal] ?? canal)}</b></td>
        <td class="num">${conCanal.filter((v) => v.cobro?.canal === canal).length}</td>
        <td class="num">${esc(money(valor))}</td>
        <td class="abrir"></td>
      </tr>`).join('');

    return `
      ${avisosDeCabecera(x.yo)}
      <div class="dev-dos dev-dos-c">
        ${tarjetaGrafica({ titulo: 'What came through a channel, in dirhams', icono: 'llave',
          id: 'dev-grafica-canales', alto: 170,
          nota: 'Contract prices of the sales each channel opened. Direct is money that came without a code.' })}
      </div>
      <section class="mod">
        <header>${ico('llave', 15)}<h4>The agency</h4></header>
        <p class="note">The agency is the organisation that sells for you: <b>you bring it and you set
          the fee it keeps</b>. For a sale it runs, it takes LNRE's place as the agency of that sale
          and appoints its own brokers. It never sees the buyer's identity check, and everything it
          does travels through the platform.</p>
        <div class="dev-mini">
          <span><b>2.50%</b> contractual fee · set by the developer</span>
          <span><b>0.50%</b> toll it pays: <b>0.30%</b> to LNRE · <b>0.20%</b> to BlockEstate</span>
        </div>
        <p class="note">Those figures come from the fee table of the platform, the same engine that
          splits every sale, and not from this screen.</p>
      </section>

      <section class="mod">
        <header>${ico('trato', 15)}<h4>What came through a channel</h4></header>
        <p class="note">Sales attributed to a broker or a creator: that is what the agency works with.</p>
        <div class="dev-tabla-caja">
          <table class="dev-tabla">
            <thead><tr><th>Channel</th><th class="num">Sales</th><th class="num">Value</th><th></th></tr></thead>
            <tbody>${filas || '<tr><td colspan="4" class="note">No sale through a channel yet.</td></tr>'}</tbody>
          </table>
        </div>
      </section>

      <section class="mod">
        <header>${ico('permiso', 15)}<h4>What the platform does not have yet</h4></header>
        <p class="note">The agency exists in the data model, with its fee and its toll, and it is the
          developer who appoints it. What is <b>not built</b> is the desk that registers an agency and
          its brokers by name: today the attribution travels through the referral codes (see
          <a href="#/dev/brokers">Brokers</a>). This screen says so rather than showing a form that
          would do nothing.</p>
      </section>`;
  });
}

/* ---------------------------------------------------------------- La organización */

export async function viewDevOrg() {
  await conDatos('#/dev/org', (x) => {
    const suyas = x.unidades.unidades ?? [];
    return `
      ${avisosDeCabecera(x.yo)}
      <div class="dev-dos dev-dos-arriba">
        <section class="mod">
          <header>${ico('sello', 15)}<h4>${esc(x.yo.nombre)}</h4>
            ${etiqueta(x.yo.estado === 'approved' ? 'Approved' : x.yo.estado,
              x.yo.estado === 'approved' && x.yo.activo ? 'green' : '')}</header>
          <dl class="kv">
            ${dato('State', x.yo.estado === 'approved' ? 'Approved' : x.yo.estado)}
            ${dato('Account', x.yo.activo ? 'Active' : 'Switched off')}
            ${dato('Trade licence', x.yo.licencia_comercial)}
            ${dato('Registration', x.yo.n_registro)}
            ${dato('Representative', x.yo.representante)}
            ${dato('Reviewed', x.yo.revisado_en ? date(x.yo.revisado_en) : 'Pending review')}
            ${dato('Units on the book', String(suyas.length))}
            ${dato('Projects', String((x.proyectos.proyectos ?? []).length))}
          </dl>
          <p class="note">Onboarding is reviewed by hand by LNRE: an organisation that is not approved
            and active cannot publish, and that check is not automated. Nothing on this screen
            changes it.</p>
        </section>

        <section class="mod">
          <header>${ico('almohadilla', 15)}<h4>What this portal never shows</h4></header>
          <p class="note">The buyer's identity check, and any figure that is
            not your own. Your portal carries your part of the money and nothing else: the split is
            frozen only when the dirhams have reached your account, and ownership is asserted only
            when the closing is signed and the registration is recorded.</p>
          <p class="note">The team desk, inviting administrators, contributors and brokers by name,
            with their permissions, is <b>not built</b> either. Today a code is what designates who
            sells, and LNRE is who creates the accounts.</p>
        </section>
      </div>`;
  });
}

/* ------------------------------------------------------------------ una venta */

export async function viewDevSale(id) {
  view().innerHTML = `
    <div class="lab"><span>Developer portal</span><span class="dash"></span></div>
    <div class="dev-carga">${loading(3)}</div>`;
  let v;
  try {
    v = await api.devSale(id);
  } catch (err) {
    view().innerHTML = `<div class="lab"><span>Developer portal</span><span class="dash"></span></div>
      ${empty('This sale is not yours to see', 'The sale you asked for is not in this book.', '')}`;
    void err;
    return;
  }
  const nombre = `${tipoLabel(v.unidad?.tipo)} in ${v.proyecto ?? ''}`;
  await conDatos('#/dev/sales', (x) => cuerpoVenta(v, x), '', nombre);

  // The channel is a word until it is opened: the profile of whoever brought the sale is one click
  // away, and a sale with several hands opens them all.
  const quien = view().querySelector('#dev-quien');
  view().querySelector('[data-quien]')?.addEventListener('click', () => quien?.showModal());
  quien?.querySelectorAll('[data-cerrar]').forEach((b) => b.addEventListener('click', () => quien.close()));
  quien?.addEventListener('click', (e) => { if (e.target === quien) quien.close(); });
}

/* ---- who brought the sale: the name behind the channel -------------------------------------- */

/** The tone of each role's tag, so the eye separates a creator from a house broker at a glance. */
const ROL_TONO = { creador: 'green', introductor: 'coin', agencia: '', desarrollador: '' };

/** Two letters of the name for the round mark. No avatar is invented for a person who never sent one. */
function iniciales(nombre) {
  const partes = String(nombre ?? '?').trim().split(/\s+/).filter(Boolean).slice(0, 2);
  const letras = partes.map((p) => p[0] ?? '').join('');
  return (letras || '?').toUpperCase();
}

/**
 * The line under the name, built from the fields and never from the free-text title: the title is
 * whatever an operator typed into the code, and half of it is not in English.
 */
function oficioDe(q) {
  if (q.rol === 'desarrollador') return "The developer's own sales desk";
  if (q.rol === 'agencia') return q.agencia ? `Agency · ${q.agencia}` : 'Agency';
  if (q.rol === 'introductor') {
    const casa = q.licencia ?? q.agencia;
    return casa ? `Broker at ${casa}` : 'Broker, introduced the buyer';
  }
  return q.plataforma ? `Publishes on ${q.plataforma}` : 'Content creator';
}

/**
 * One profile, as the developer is allowed to see it: who they are, what they sell through and
 * whether their identity was checked. Never what they are paid — the split is BlockEstate's book,
 * and this screen is the developer's.
 *
 */
function fichaDe(q) {
  const seguidores = q.seguidores === null || q.seguidores === undefined ? ''
    : `${Number(q.seguidores).toLocaleString('en-GB')} followers`;
  const propio = q.rol === 'desarrollador';
  return `
    <article class="dev-perfil">
      <header class="dev-perfil-cab">
        <span class="dev-perfil-ini" aria-hidden="true">${esc(iniciales(q.nombre))}</span>
        <div class="dev-perfil-quien">
          <b>${esc(q.nombre)}</b>
          <small>${esc(oficioDe(q))}</small>
        </div>
        ${etiqueta(q.rol_etiqueta, ROL_TONO[q.rol] ?? '')}
      </header>
      <dl class="kv">
        ${q.codigo ? dato('Code', q.codigo, true) : ''}
        ${dato('Platform', q.plataforma)}
        ${dato('Handle', q.handle, true)}
        ${dato('Audience', seguidores)}
        ${dato('Country', q.pais)}
        ${dato('Niche', q.industria)}
        ${q.kyc ? datoHtml('Identity check', etiqueta(q.kyc, q.kyc === 'Approved' ? 'green' : 'coin')) : ''}
        ${dato('Agency', q.agencia)}
        ${dato('Licensed broker', q.licencia)}
        ${dato('RERA number', q.rera_numero, true)}
        ${dato('Commercial licence', q.licencia_comercial, true)}
        ${dato('Registration', q.registro, true)}
        ${q.activo === false ? datoHtml('Status', etiqueta('Switched off', 'coin')) : ''}
      </dl>
    </article>`;
}

/** The pop-up: every hand that took part, one under another, because a sale can come from more than one. */
function bloqueQuien(quienes) {
  const n = quienes.length;
  return `
    <dialog class="dev-modal" id="dev-quien">
      <div class="dev-modal-caja">
        <header class="dev-modal-cab">
          <div>
            <span class="dev-modal-kicker">Who brought the sale</span>
            <h4>${n === 1 ? esc(quienes[0].rol_etiqueta) : esc(`${n} people on this sale`)}</h4>
            <small class="muted">${n > 1
              ? 'A mixed sale: every hand that touched it, with the role it had.'
              : quienes[0].rol === 'desarrollador'
                ? 'No code outside the house brought this sale.'
                : ''}</small>
          </div>
          <button class="dev-modal-x" type="button" data-cerrar aria-label="Close">×</button>
        </header>
        <div class="dev-modal-cuerpo dev-quien-lista">
          ${quienes.map((q) => fichaDe(q)).join('')}
        </div>
        <footer class="dev-modal-pie">
          <p class="note">${quienes.every((q) => q.rol === 'desarrollador')
            ? 'No outside code brought this sale, so there is no commission on it: the buyer came to the house.'
            : `Who brought a sale is the developer's business, and this is who it was.
               What each of them is paid is not: the commission split stays between BlockEstate and them.`}</p>
          <button class="btn ghost" type="button" data-cerrar>Close</button>
        </footer>
      </div>
    </dialog>`;
}

/** El cuerpo de una venta: qué se vendió, por dónde va, y qué parte del dinero es suya. */
function cuerpoVenta(v, x) {
  const c = v.cobro ?? {};
  const quienes = v.intervinientes ?? [];
  const roles = [...new Set(quienes.map((q) => q.rol_etiqueta))];
  // The word for the channel, and the way in to the people behind it: one name, or a list if the
  // sale came from more than one hand.
  const canal = CANAL[c.canal] ?? roles.join(' + ') ?? '';
  const canalCelda = quienes.length
    ? `<button class="dev-quien" type="button" data-quien aria-haspopup="dialog">
        ${ico('grupo', 13)}<span>${esc(roles.join(' + ') || canal)}</span>
        <small>${esc(quienes.length === 1 ? 'see the profile' : `see the ${quienes.length} profiles`)}</small>
      </button>`
    : esc(canal);
  const aqui = PASOS.indexOf(v.estado);
  const linea = PASOS.map((p, i) => `
    <div class="dev-paso${i === aqui ? ' aqui' : ''}${i < aqui ? ' hecho' : ''}">
      <span class="punto"></span><span>${esc(VENTA[p] ?? p)}</span>
    </div>`).join('');
  const enCalle = !PASOS.includes(v.estado);

  return `
    ${avisosDeCabecera(x.yo)}
    <p class="muted">${etiqueta(VENTA[v.estado] ?? v.estado,
      v.estado === 'business_completion_approved' ? 'green' : '')}${
      v.creada_en ? ` · reserved ${esc(date(v.creada_en))}` : ''} ·
      <a href="#/dev/sales">back to the sales</a></p>
    <div class="lay">
      <div>
        <section class="mod">
          <header>${ico('trato', 15)}<h4>The sale</h4></header>
          <dl class="kv">
            ${dato('Contract price', v.precio_aed)}
            ${dato('Unit', [tipoLabel(v.unidad?.tipo),
              v.unidad?.habitaciones ? `${v.unidad.habitaciones} bed` : null,
              v.unidad?.superficie_sqft ? `${v.unidad.superficie_sqft.toLocaleString('en-GB')} sqft` : null].filter(Boolean).join(' · '))}
            ${dato('Where', [v.unidad?.comunidad ?? v.proyecto, v.unidad?.emirato].filter(Boolean).join(' · '))}
            ${datoHtml('Channel', canalCelda)}
            ${dato('Registration', v.estado_registro === 'registered'
              ? 'Registered with the Land Department' : 'Not registered yet')}
          </dl>
          <p class="note">A sale is a sale. Ownership is only asserted when the closing is signed and
            the registration is recorded.</p>
        </section>

        <section class="mod">
          <header>${ico('avance', 15)}<h4>Where it stands</h4></header>
          ${linea}
          ${enCalle ? `<p class="note">This sale is outside the main path: <b>${esc(VENTA[v.estado] ?? v.estado)}</b>.
            A person is looking at it; nothing moves on its own.</p>` : ''}
        </section>

        <section class="mod">
          <header>${ico('banco', 15)}<h4>Your collection</h4></header>
          <dl class="kv">
            ${dato('Settlement', enIngles(c.estado, COBRO, 'Pending the bank'))}
            ${dato('Bank', c.banco)}
            ${dato('Provider', c.proveedor)}
            ${dato('Conversion', c.referencia, true)}
            ${dato('AED in your account', c.aed_liquidado)}
            ${dato('Your share', c.neto_aed)}
          </dl>
          <p class="note">${esc(c.afirmacion ?? '')}. The split is frozen only when the dirhams have
            reached your account; before that there is nothing to promise.</p>
        </section>
      </div>

      <aside class="rail">
        <div class="rail-box">
          <h3>${ico('almohadilla', 15)} Nothing else</h3>
          <p class="note">This screen carries your part of the money. What the buyer paid in fees, and
            anything about their identity check, is not shown here and is not yours to see.</p>
        </div>
        <div class="rail-box">
          <h3>${ico('obra', 15)} The unit</h3>
          <p class="note">Open the property sheet to see it as the buyer sees it, badge and all.</p>
          ${v.unidad_id ? `<a class="btn ghost" href="#/unit/${esc(v.unidad_id)}">Open the unit</a>` : ''}
        </div>
      </aside>
    </div>
    ${quienes.length ? bloqueQuien(quienes) : ''}`;
}
