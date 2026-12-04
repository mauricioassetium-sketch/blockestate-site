/**
 * The two desks: the broker's and the content creator's.
 *
 * What this is, said plainly: the SCREENS, built and working, over the book of the demonstration.
 * The data below is the demo's own book and is labelled as such on screen. The backend routes that
 * would feed a real broker and a real creator are the next piece of work, they are written down in
 * DOC-0005, block by block, with the permission each one needs and where its data comes from. Until
 * they exist, this is a desk you can look at and walk through, not a desk that settles anything.
 */
import { date, esc, ico, logoHtml, money } from '../ui.js';
import { api } from '../api.js';
import { COLORES, donaDeEstados, lineaDeMeses } from './graficas.js';
import { go } from '../router.js';

const view = () => document.getElementById('view');

/** The demo's book for the broker: his clients, his holds, his codes and what he has earned. */
const LIBRO_BROKER = {
  yo: {
    nombre: 'Omar Haddad', organizacion: 'LNRE Development LLC', codigo: 'BROKER-ALPHA',
    canal: 'Broker', desde: '2026-03-14', licencia: 'DED-100001',
    correo: 'omar@alpha-realty.ae', telefono: '+971 50 000 0000',
    // Lo que LNRE comprobó de él, que es lo que le deja vender. La identificación la decide una
    // persona de LNRE y aquí solo se lee: el escritorio no verifica nada.
    kyc: {
      estado: 'approved', verificado_por: 'LNRE',
      revisado_en: '2026-03-12', vigencia: '2027-03-12',
      metodo: 'Identity document and selfie, checked by hand',
      documento: 'Emirates ID 784-****-****-1',
      notas: 'Name, document and phone matched. Licence checked against the trade register.',
    },
  },
  // El devengo de los últimos meses, para ver cómo se mueve (las cifras son las del libro de abajo).
  mensual: [
    ['May', 0], ['Jun', 0], ['Jul', 735000], ['Aug', 0], ['Sep', 4900000], ['Oct', 0],
  ],
  clientes: [
    { nombre: 'Client A', interes: 'Unit 1 · Downtown Dubai', estado: 'Looking', desde: '2026-09-28' },
    { nombre: 'Client B', interes: 'Unit 7 · Dubai Marina', estado: 'Reserved', desde: '2026-10-02' },
    { nombre: 'Client C', interes: 'Unit 4 · Palm Jumeirah', estado: 'Reservation expired', desde: '2026-09-11' },
  ],
  reservas: [
    { unidad: 'Unit 7 · Dubai Marina', comprador: 'Client B', estado: 'Held', caduca: '2026-10-16', importe: 220000000 },
  ],
  ventas: [
    { unidad: 'Unit 2 · Downtown Dubai', importe: 245000000, estado: 'Completion signed', cerrada: '2026-09-30' },
  ],
  devengo: [
    { concepto: 'Buyer side · 1 %', importe: 2450000, estado: 'Accrued' },
    { concepto: 'Agency side · 0.5 %', importe: 1225000, estado: 'Awaiting identification' },
    { concepto: 'Platform · 0.3 %', importe: 735000, estado: 'Accrued' },
  ],
};

/** The demo's book for the creator: his code, what it brought, and what is owed. */
const LIBRO_CREADOR = {
  yo: {
    nombre: 'Sara N.', codigo: 'CREATOR-SKY', canal: 'Content creator',
    desde: '2026-09-02', correo: 'sara@example.ae', telefono: '+971 55 000 0000',
    // Lo que le falta para poder cobrar: la cuenta la aprueba LNRE y a la persona la identifica
    // LNRE, a mano. Mientras eso no pase, no hay nada que soltar.
    kyc: {
      estado: 'pending', aprobado: false, identificado: false,
      revisado_en: null, vigencia: null,
      metodo: 'Identity document and selfie, checked by hand',
      documento: 'Not filed yet',
      notas: 'The account is waiting for LNRE. Nothing is released before the account is approved and '
        + 'the person is identified.',
    },
    canales: ['Instagram', 'X'],
  },
  // Los leads que trajo su código, mes a mes.
  mensual: [['May', 0], ['Jun', 0], ['Jul', 1], ['Aug', 2], ['Sep', 4], ['Oct', 0]],
  traido: [
    { unidad: 'Unit 1 · Downtown Dubai', cuando: '2026-10-04', estado: 'Enquiry' },
    { unidad: 'Unit 2 · Downtown Dubai', cuando: '2026-09-28', estado: 'Enquiry' },
    { unidad: 'Unit 9 · Dubai Marina', cuando: '2026-09-21', estado: 'Viewing arranged' },
  ],
  ventas: [],
  devengo: [
    { concepto: 'Creator side · 1 %', importe: 0, estado: 'Nothing to release yet' },
  ],
};

/* ------------------------------------------------------------------ the broker's desk */

export async function viewBroker() {
  const b = LIBRO_BROKER;
  const aed = (fils) => money(fils);
  const kyc = b.yo.kyc;
  const devengado = b.devengo.reduce((t2, d) => t2 + d.importe, 0);
  const fila = (a, b2, c = '') => `<tr><td>${esc(a)}</td><td>${esc(b2)}</td>${c ? `<td class="num">${esc(c)}</td>` : ''}</tr>`;

  view().innerHTML = `
    <div class="wrap">
      <div class="desk-head">
        <div class="desk-quien">
          ${logoHtml(b.yo.organizacion, null, false, true)}
          <div>
          <span class="dev-nav-lab">Broker</span>
          <h1>${esc(b.yo.nombre)}</h1>
          <p class="muted">${esc(b.yo.organizacion)} · code <b>${esc(b.yo.codigo)}</b> · since ${esc(date(b.yo.desde))}</p>
          </div>
        </div>
        <div class="desk-nota">
          This is the demonstration book: the screen is real, the figures are the demo's.
          The routes that feed a live desk are the next piece of work (DOC-0005).
        </div>
      </div>

      <div class="desk-ficha">
        ${logoHtml(b.yo.organizacion, null, false, true)}
        <div class="desk-ficha-txt">
          <b>${esc(b.yo.nombre)}</b>
          <span>${esc(b.yo.canal)} · ${esc(b.yo.organizacion)} · licence ${esc(b.yo.licencia)}</span>
          <span>${esc(b.yo.correo)} · ${esc(b.yo.telefono)}</span>
        </div>
        <button type="button" class="sello-kyc${kyc.estado === 'approved' ? ' ok' : ''}" id="abrir-kyc"
          aria-haspopup="dialog">
          ${ico('sello', 15)}
          <span>${kyc.estado === 'approved' ? `Verified by ${esc(kyc.verificado_por)}` : 'Identity check pending'}</span>
          ${kyc.vigencia ? `<i>until ${esc(date(kyc.vigencia))}</i>` : ''}
        </button>
      </div>

      <div class="desk-kpis">
        <div class="desk-cuadro"><span>Clients</span><b>${b.clientes.length}</b></div>
        <div class="desk-cuadro"><span>Active holds</span><b>${b.reservas.length}</b></div>
        <div class="desk-cuadro"><span>Sales closed</span><b>${b.ventas.length}</b></div>
        <div class="desk-cuadro"><span>Accrued</span><b class="chico">${esc(aed(devengado))}</b></div>
      </div>

      <div class="desk-dos">
        <section class="desk-panel">
          <header>${ico('campana', 15)}<h2>What needs you</h2></header>
          <ul class="desk-aviso-lista">
            ${b.reservas.map((r) => `<li><b>${esc(r.unidad)}</b>
              <span>Held for ${esc(r.comprador)} until ${esc(date(r.caduca))}. One hold per unit, and it
              runs out on its own: after that the unit goes back to the market.</span></li>`).join('')}
            ${b.devengo.filter((d) => d.estado !== 'Accrued').map((d) => `<li><b>${esc(d.concepto)}</b>
              <span>${esc(d.estado)}: nothing is released before that person's identity is checked.</span></li>`).join('')}
            <li><b>Your code is ${esc(b.yo.codigo)}</b>
              <span>It is what says who brought the buyer. It is not a link, it cannot be changed, and it
              does not decide the fee: the fee table does.</span></li>
          </ul>
        </section>

        <section class="desk-panel">
          <header>${ico('trato', 15)}<h2>What you have earned</h2></header>
          <div class="desk-grafica">
            <canvas id="desk-grafica-devengo" height="150" aria-label="Accrued by month"></canvas>
            <p class="desk-grafica-nota">What has accrued each month, in dirhams. Fees are frozen only
              when the money has reached the developer.</p>
          </div>
        </section>
      </div>

      <div class="desk-dos">
        <section class="desk-panel">
          <header>${ico('grupo', 15)}<h2>Your clients, by stage</h2></header>
          <div class="desk-grafica">
            <canvas id="desk-grafica-clientes" height="150" aria-label="Clients by stage"></canvas>
            <ul class="desk-leyenda">
              <li><i style="background:#16A34A"></i>Reserved</li>
              <li><i style="background:#0969da"></i>Looking</li>
              <li><i style="background:#cbd0dd"></i>Reservation expired</li>
            </ul>
          </div>
        </section>

        <section class="desk-panel">
          <header>${ico('banco', 15)}<h2>The fee, and what is yours</h2></header>
          <table class="tabla"><thead><tr><th>Concept</th><th>State</th><th class="num">Amount</th></tr></thead><tbody>
            ${b.devengo.map((d) => `<tr><td>${esc(d.concepto)}</td><td>${esc(d.estado)}</td><td class="num">${esc(aed(d.importe))}</td></tr>`).join('')}
            <tr><td><b>Total accrued</b></td><td></td><td class="num"><b>${esc(aed(devengado))}</b></td></tr>
          </tbody></table>
          <p class="desk-pie-nota">1 % on the buyer side, 0.5 % on the agency side and 0.3 % for crossing
            the river. The platform pays; the fee table decides, not this screen.</p>
        </section>
      </div>

      <section class="desk-panel desk-tablas">
        <header>${ico('grupo', 15)}<h2>My clients</h2></header>
        <p class="desk-panel-nota">Only mine. A broker never sees another broker's book.</p>
        <table class="tabla t3"><thead><tr><th>Client</th><th>Looking at</th><th>State</th></tr></thead><tbody>
          ${b.clientes.map((c) => fila(c.nombre, c.interes, c.estado)).join('')}
        </tbody></table>
      </section>

      <section class="desk-panel desk-tablas">
        <header>${ico('fecha', 15)}<h2>Holds</h2></header>
        <p class="desk-panel-nota">One active reservation per unit, and it runs out on its own (BR-003).</p>
        <table class="tabla t4"><thead><tr><th>Unit</th><th>Buyer</th><th>State</th><th class="num">Expires</th></tr></thead><tbody>
          ${b.reservas.map((r) => `<tr><td>${esc(r.unidad)}</td><td>${esc(r.comprador)}</td><td>${esc(r.estado)}</td><td class="num">${esc(date(r.caduca))}</td></tr>`).join('')}
        </tbody></table>
      </section>

      <section class="desk-panel desk-tablas">
        <header>${ico('trato', 15)}<h2>Sales</h2></header>
        <table class="tabla t4"><thead><tr><th>Unit</th><th>State</th><th class="num">Amount</th><th class="num">Closed</th></tr></thead><tbody>
          ${b.ventas.map((v) => `<tr><td>${esc(v.unidad)}</td><td>${esc(v.estado)}</td><td class="num">${esc(aed(v.importe))}</td><td class="num">${esc(date(v.cerrada))}</td></tr>`).join('')}
        </tbody></table>
      </section>

      <section class="desk-panel">
        <header>${ico('permiso', 15)}<h2>What a broker cannot do</h2></header>
        <ul class="desk-limites">
          <li>Publish a listing, or change the contract price.</li>
          <li>See the buyer's identity papers.</li>
          <li>See another broker's clients, codes or sales.</li>
          <li>Show a draft, a suspended listing, or a price that is not the published one.</li>
          <li>Decide an identity check: that is LNRE's, in person, and this desk only reads the outcome.</li>
        </ul>
      </section>

      <div class="desk-volver"><button class="btn ghost" type="button" id="desk-atras">Back to the catalogue</button></div>
    </div>`;

  view().querySelector('#desk-atras').addEventListener('click', () => go('/search'));
  view().querySelector('#abrir-kyc').addEventListener('click', () => abrirFichaVerificacion(b.yo, 'broker'));

  // Los dos gráficos del escritorio, con la misma pieza que el resto de la casa.
  const linea = view().querySelector('#desk-grafica-devengo');
  // La serie viaja en FILS como el resto de la casa: se pinta en dirhams, o el eje dice millones
  // cuando son miles (el mismo error de unidades que ya apareció en el libro por proyecto).
  if (linea) {
    lineaDeMeses(linea, b.mensual.map(([mes, v]) => [mes, v / 100]),
      { formato: (n) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n))) });
  }
  const dona = view().querySelector('#desk-grafica-clientes');
  if (dona) {
    donaDeEstados(dona, [
      ['Reserved', b.clientes.filter((c) => c.estado === 'Reserved').length, COLORES.publicado],
      ['Looking', b.clientes.filter((c) => c.estado === 'Looking').length, COLORES.reservado],
      ['Reservation expired', b.clientes.filter((c) => /expired/i.test(c.estado)).length, COLORES.sinAnuncio],
    ], { etiqueta: 'CLIENTS' });
  }
}

/* ------------------------------------------------------------------ the creator's desk */

export async function viewCreador() {
  // Con sesión, el escritorio lee el dinero real del creador. Sin sesión, queda el libro de
  // demostración, marcado como tal: la pantalla se puede mirar sin inventar cifras propias.
  try {
    const vivo = await api.creadorMe();
    if (vivo && vivo.su_parte) return viewCreadorVivo(vivo);
  } catch { /* sin sesión: se enseña el programa, no cifras de nadie */ }
  return viewCreadorPrograma();
}

/** La portada del programa para quien no ha entrado: qué se cobra, en qué orden, y cómo se empieza. */
function viewCreadorPrograma() {
  view().innerHTML = `
    <div class="wrap">
      <div class="desk-head">
        <div class="desk-quien">
          <div>
            <span class="dev-nav-lab">Creator programme</span>
            <h1>Bring a buyer. Get paid in dirhams.</h1>
            <p class="muted">A code, a sale, a statement. Nothing else to learn.</p>
          </div>
        </div>
        <div class="desk-sellos">
          <button type="button" class="btn-primario" id="entrar">Sign in</button>
          <a class="btn-ghost" href="mailto:info@blockestate.ae?subject=Creator%20programme">Talk to LNRE</a>
        </div>
      </div>

      <div class="desk-saldo">
        <div class="desk-saldo-fila tres">
          <div class="desk-bloque"><span>Per approved lead</span><b>AED 120</b><i>the month the buyer passes LNRE</i></div>
          <div class="desk-bloque"><span>Per sale</span><b>0.8 %</b><i>of the price, when it closes inside the 90 day window</i></div>
          <div class="desk-bloque total"><span>Leader</span><b>+0.10 %</b><i>for a year</i></div>
        </div>
        <p class="desk-pie">Two payments: <b>AED 120 for every lead LNRE approves</b> and <b>0.8 % of the price</b> when the sale closes. If the buyer closes outside the 90 day window, the sale belongs to the platform and pays no commission. The statement is issued and paid with a bank reference.</p>
      </div>

      <div class="desk-dos">
        <section class="desk-panel">
          <header>${ico('permiso', 15)}<h2>The three roles</h2></header>
          <ul class="desk-aviso-lista">
            <li><b>Creator</b><span>your code, your leads and your sales. 120 AED per approved lead, plus 0.8 % when the sale closes.</span></li>
            <li><b>Team partner</b><span>your own code plus a share of the creators you bring.</span></li>
            <li><b>Leader · same rank</b><span>the full 0.8 % plus 0.10 % for a year. Whoever brought you takes a one-off bounty, never a cut of your team.</span></li>
          </ul>
        </section>
        <section class="desk-panel">
          <header>${ico('campana', 15)}<h2>How it works</h2></header>
          <ul class="desk-aviso-lista">
            <li><b>1 · You get a code</b><span>and a link. Quote it at the reservation.</span></li>
            <li><b>2 · The buyer passes LNRE</b><span>the lead is approved and 120 AED are accrued to you.</span></li>
            <li><b>3 · The sale closes</b><span>your 0.8 % is frozen and shows as Pending.</span></li>
            <li><b>4 · You get paid</b><span>leads at the month close, commissions with the statement, always with a reference.</span></li>
            <li><b>There is no tree below you</b><span>if you are a creator: you are paid for your own sales, nobody else's.</span></li>
          </ul>
        </section>
      </div>

      <p class="desk-reglas">Badges declare the scope and the date of the evidence; they are not a guarantee of title. Nothing here is investment advice.</p>
    </div>`;
  const b = view().querySelector('#entrar');
  if (b) b.addEventListener('click', () => go('/login'));
}

/** El libro de demostración de siempre, por si hiciera falta volver a él. */
function viewCreadorDemo() {
  const c = LIBRO_CREADOR;
  const aed = (fils) => money(fils);
  const k = c.yo.kyc;
  const leads = c.traido.length;
  const devengado = c.devengo.reduce((t2, d) => t2 + d.importe, 0);
  const puedeCobrar = !!(k.aprobado && k.identificado);
  const porEstado = (re) => c.traido.filter((l) => re.test(l.estado)).length;

  view().innerHTML = `
    <div class="wrap">
      <div class="desk-head">
        <div class="desk-quien">
          ${logoHtml(c.yo.nombre, null, false, true)}
          <div>
          <span class="dev-nav-lab">Content creator</span>
          <h1>${esc(c.yo.nombre)}</h1>
          <p class="muted">code <b>${esc(c.yo.codigo)}</b> · since ${esc(date(c.yo.desde))}</p>
          </div>
        </div>
        <div class="desk-nota">This is the demonstration book: the screen is real, the figures are the demo's.</div>
      </div>

      <div class="desk-ficha">
        ${logoHtml(c.yo.nombre, null, false, true)}
        <div class="desk-ficha-txt">
          <b>${esc(c.yo.nombre)}</b>
          <span>${esc(c.yo.canal)} · ${c.yo.canales ? esc(c.yo.canales.join(' · ')) : ''}</span>
          <span>${esc(c.yo.correo)} · ${esc(c.yo.telefono)}</span>
        </div>
        <button type="button" class="sello-kyc${puedeCobrar ? ' ok' : ''}" id="abrir-kyc" aria-haspopup="dialog">
          ${ico('sello', 15)}
          <span>${k.aprobado ? `Approved by ${esc(k.verificado_por ?? 'LNRE')}` : 'Waiting for LNRE'}</span>
          <i>${k.identificado ? 'identified' : 'not identified'}</i>
        </button>
      </div>

      <div class="desk-aviso">
        <b>Before anything is paid:</b> the account has to be approved by LNRE, and the person identified.
        ${puedeCobrar ? '' : 'Today this account is <b>not approved</b>, so nothing can be released.'}
      </div>

      <div class="desk-kpis">
        <div class="desk-cuadro"><span>Brought by my code</span><b>${leads}</b></div>
        <div class="desk-cuadro"><span>Viewings arranged</span><b>${porEstado(/Viewing/i)}</b></div>
        <div class="desk-cuadro"><span>Sales</span><b>${c.ventas.length}</b></div>
        <div class="desk-cuadro"><span>Accrued</span><b class="chico">${esc(aed(devengado))}</b></div>
      </div>

      <div class="desk-dos">
        <section class="desk-panel">
          <header>${ico('campana', 15)}<h2>What needs you</h2></header>
          <ul class="desk-aviso-lista">
            ${k.aprobado ? '' : `<li><b>The account is not approved</b>
              <span>LNRE approves the account by hand. Until then no sale can be attributed to this code,
              and nothing is released.</span></li>`}
            ${k.identificado ? '' : `<li><b>The person is not identified</b>
              <span>Before any money moves, the person behind the code is identified. It is done by hand,
              and this desk only reads the outcome.</span></li>`}
            <li><b>You are not a broker</b>
              <span>What you do is promote and refer leads. You do not carry out the regulated act, you do
              not take the buyer's papers, and you do not close anything.</span></li>
            <li><b>Your fee is charged when the sale closes</b>
              <span>Referral fee at closing. A lead that never closes pays nothing, and no figure is shown
              here: the split comes from the ecosystem contract, not from this screen.</span></li>
          </ul>
        </section>

        <section class="desk-panel">
          <header>${ico('trato', 15)}<h2>What your code has brought</h2></header>
          <div class="desk-grafica">
            <canvas id="desk-grafica-leads" height="150" aria-label="Leads by month"></canvas>
            <p class="desk-grafica-nota">Leads a month, by month. A lead is not a sale: it is only the door
              where the buyer came in.</p>
          </div>
        </section>
      </div>

      <div class="desk-dos">
        <section class="desk-panel">
          <header>${ico('grupo', 15)}<h2>Where each lead stands</h2></header>
          <div class="desk-grafica">
            <canvas id="desk-grafica-leads-estado" height="150" aria-label="Leads by state"></canvas>
            <ul class="desk-leyenda">
              <li><i style="background:#16A34A"></i>Viewing arranged</li>
              <li><i style="background:#0969da"></i>Enquiry</li>
            </ul>
          </div>
        </section>

        <section class="desk-panel">
          <header>${ico('banco', 15)}<h2>The fee, and when it is charged</h2></header>
          <table class="tabla"><thead><tr><th>Concept</th><th>State</th><th class="num">Amount</th></tr></thead><tbody>
            ${c.devengo.map((d) => `<tr><td>${esc(d.concepto)}</td><td>${esc(d.estado)}</td><td class="num">${esc(aed(d.importe))}</td></tr>`).join('')}
            <tr><td><b>Total accrued</b></td><td></td><td class="num"><b>${esc(aed(devengado))}</b></td></tr>
          </tbody></table>
          <p class="desk-pie-nota">The referral fee is charged at closing and its share comes from the
            ecosystem contract. The platform pays; this screen does not decide a number.</p>
        </section>
      </div>

      <section class="desk-panel desk-tablas">
        <header>${ico('grupo', 15)}<h2>What came in with my code</h2></header>
        <p class="desk-panel-nota">Only mine. A creator never sees another creator's leads.</p>
        <table class="tabla t3"><thead><tr><th>Unit</th><th>When</th><th>State</th></tr></thead><tbody>
          ${c.traido.map((l) => `<tr><td>${esc(l.unidad)}</td><td>${esc(date(l.cuando))}</td><td>${esc(l.estado)}</td></tr>`).join('')}
        </tbody></table>
      </section>

      <section class="desk-panel desk-tablas">
        <header>${ico('trato', 15)}<h2>Sales</h2></header>
        ${c.ventas.length ? `<table class="tabla t3"><thead><tr><th>Unit</th><th>State</th><th class="num">Amount</th></tr></thead><tbody>
          ${c.ventas.map((v) => `<tr><td>${esc(v.unidad)}</td><td>${esc(v.estado)}</td><td class="num">${esc(aed(v.importe))}</td></tr>`).join('')}
        </tbody></table>` : '<p class="desk-panel-nota">No sale from this code yet. A lead that never closes pays nothing.</p>'}
      </section>

      <section class="desk-panel">
        <header>${ico('permiso', 15)}<h2>What a creator cannot do</h2></header>
        <ul class="desk-limites">
          <li>Act as a broker: the regulated act is LNRE's, and it is done under its licence.</li>
          <li>Take the buyer's identity papers, or ask for them.</li>
          <li>Promise a price, a discount or a closing date.</li>
          <li>Publish a listing, or use a draft or a suspended one.</li>
          <li>Choose the fee, or change what the ecosystem contract says.</li>
          <li>See another creator's leads, codes or sales.</li>
        </ul>
      </section>

      <div class="desk-volver"><button class="btn ghost" type="button" id="desk-atras">Back to the catalogue</button></div>
    </div>`;

  view().querySelector('#desk-atras').addEventListener('click', () => go('/search'));
  view().querySelector('#abrir-kyc').addEventListener('click', () => abrirFichaVerificacion(c.yo, 'creator'));

  const linea = view().querySelector('#desk-grafica-leads');
  if (linea) {
    lineaDeMeses(linea, c.mensual.map(([mes, v]) => [mes, v]),
      { formato: (n) => String(Math.round(n)) });
  }
  const dona = view().querySelector('#desk-grafica-leads-estado');
  if (dona) {
    donaDeEstados(dona, [
      ['Viewing arranged', porEstado(/Viewing/i), COLORES.publicado],
      ['Enquiry', porEstado(/Enquiry/i), COLORES.reservado],
    ], { etiqueta: 'LEADS' });
  }
}

/* ------------------------------------------------------------------ la ficha de verificación
 * La misma ventana para el bróker y para el creador: quién es, quién lo comprobó, cuándo, hasta
 * cuándo vale y qué documento hay, con el aviso de que aquí no se decide nada. La decisión es de LNRE,
 * hecha por una persona (CD-008), y el número del documento va enmascarado.
 */
function abrirFichaVerificacion(yo, tipo = 'broker') {
  const k = yo.kyc ?? {};
  const iniciales = String(yo.nombre ?? '').split(/\s+/).slice(0, 2).map((p) => p[0] ?? '').join('').toUpperCase();
  const filas = tipo === 'creator'
    ? [
      ['Account', k.aprobado ? 'Approved' : 'Waiting for LNRE', k.aprobado],
      ['Person', k.identificado ? 'Identified' : 'Not identified yet', k.identificado],
      ['Decided by', 'LNRE, by hand', false],
      ['Checked on', k.revisado_en ? date(k.revisado_en) : 'Not yet', false],
      ['Valid until', k.vigencia ? date(k.vigencia) : 'Not yet', false],
      ['Method', k.metodo ?? 'Identity document and selfie, checked by hand', false],
      ['Document', k.documento ?? 'Not filed yet', false],
      ['Channels', (yo.canales ?? []).join(' · ') || 'Not declared', false],
      ['Contact', `${yo.correo ?? ''} · ${yo.telefono ?? ''}`, false],
    ]
    : [
      ['State', k.estado === 'approved' ? 'Approved' : 'Pending', k.estado === 'approved'],
      ['Decided by', `${k.verificado_por ?? 'LNRE'}, by hand`, false],
      ['Checked on', k.revisado_en ? date(k.revisado_en) : 'Not yet', false],
      ['Valid until', k.vigencia ? date(k.vigencia) : 'Not yet', false],
      ['Method', k.metodo ?? '', false],
      ['Document', k.documento ?? '', false],
      ['Contact', `${yo.correo ?? ''} · ${yo.telefono ?? ''}`, false],
    ];

  document.querySelector('.kyc-modal')?.remove();
  const caja = document.createElement('div');
  caja.className = 'kyc-modal';
  caja.innerHTML = `
    <div class="kyc-panel" role="dialog" aria-modal="true" aria-label="Identity and account check">
      <div class="kyc-head">
        <b>${tipo === 'creator' ? 'Account and identity' : 'Identity check'}</b>
        <button type="button" class="kyc-x" aria-label="Close">✕</button>
      </div>
      <div class="kyc-cuerpo">
        <div class="kyc-foto" aria-hidden="true">
          <span class="kyc-iniciales">${esc(iniciales)}</span>
          <span class="kyc-foto-pie">Photo on file, from the check</span>
        </div>
        <div class="kyc-datos">
          <b class="kyc-nombre">${esc(yo.nombre)}</b>
          <span class="kyc-sub">${esc(yo.canal ?? '')} · ${esc(yo.organizacion ?? '')} ${esc(yo.codigo ?? '')}</span>
          <dl class="kyc-lista">
            ${filas.map(([etiqueta, valor, bueno]) => `<dt>${esc(etiqueta)}</dt><dd${bueno ? ' class="ok"' : ''}>${esc(valor)}</dd>`).join('')}
          </dl>
          <p class="kyc-nota">${esc(k.notas ?? '')}</p>
          <p class="kyc-aviso">This desk only reads it. The decision is LNRE's, made by a person, and
            nothing here approves or releases anything.</p>
        </div>
      </div>
    </div>`;
  document.body.appendChild(caja);
  document.body.classList.add('sin-scroll');
  const cerrar = () => { caja.remove(); document.body.classList.remove('sin-scroll'); document.removeEventListener('keydown', tecla); };
  function tecla(e) { if (e.key === 'Escape') cerrar(); }
  document.addEventListener('keydown', tecla);
  caja.querySelector('.kyc-x').addEventListener('click', cerrar);
  caja.addEventListener('click', (e) => { if (e.target === caja) cerrar(); });
  caja.querySelector('.kyc-x').focus();
}


/**
 * El escritorio del creador con datos vivos: su código, su reparto, lo vendido y lo que le falta para
 * cobrar. Nada de esto lo decide la pantalla: lee lo que el motor congeló en cada venta.
 */
function viewCreadorVivo(d) {
  const cap = (s) => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : '');
  const ESTADO = { devengada: 'Accrued', pagadera: 'Pending payment', pagada: 'Paid', revertida: 'Reversed' };
  const TONO = { devengada: 'neu', pagadera: 'amb', pagada: 'ok', revertida: 'bad' };
  const KYC = { aprobado: 'approved', pendiente: 'pending', rechazado: 'rejected', not_started: 'not started' };

  const nombre = d.beneficiario?.nombre ?? 'Content creator';
  const kyc = d.beneficiario?.kyc_estado ?? null;
  const aprobado = kyc === 'aprobado';
  const esPartner = d.tipo === 'team_partner';
  const esLider = d.tipo === 'lider';
  const conEquipo = esPartner || esLider;
  const codigos = d.codigos ?? [];
  const ventas = d.ventas ?? [];
  const p = d.su_parte ?? {};
  const prog = d.programa ?? { leads_aprobados: 0, lead_fils: 0, pool_fils: 0, pagado_fils: 0, pendiente_fils: 0 };
  const red = d.red;
  const tramos = (d.reparto ?? []).flatMap((r) => r.tramos.map((x) => ({ ...x, codigo: r.codigo })));
  const propio = tramos.find((x) => x.rol === 'creador');
  const ajeno = tramos.find((x) => x.rol === 'introductor');
  const total = Number(p.devengado_fils ?? 0) + Number(p.pendiente_fils ?? 0) + Number(p.liberado_fils ?? 0);
  const codigo = codigos[0]?.codigo ?? '';
  const link = codigo ? `https://blockestate.ae/marketplace/?ref=${encodeURIComponent(codigo)}` : '';
  const pct = (pb) => (pb / 100).toFixed(2) + ' %';
  const rol = esLider ? 'Team leader' : esPartner ? 'Team partner' : 'Content creator';

  const estado = { tab: 'overview', filtro: 'todos', cuenta: null, inbox: null, panelErr: '', ok: '', docUrl: null, ocupado: false };

  // The account — wallet, identity, withdrawals, messages — is fetched when a tab needs it, so the
  // overview opens at the speed it always had and a failing queue does not blank the desk.
  const cargarCuenta = async () => {
    try {
      estado.cuenta = await api.creadorCuenta();
      estado.panelErr = '';
    } catch (e) {
      estado.panelErr = e?.message ?? 'The account could not be read.';
    }
  };
  const cargarMensajes = async () => {
    try {
      estado.inbox = await api.creadorMensajes();
      estado.panelErr = '';
    } catch (e) {
      estado.panelErr = e?.message ?? 'The inbox could not be read.';
    }
  };

  const fecha = (v) => (v ? new Date(v).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
  const fechaHora = (v) => (v ? new Date(v).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
  const corta = (s, n = 18) => (s && s.length > n * 2 ? `${s.slice(0, n)}…${s.slice(-6)}` : s ?? '');

  const cargando = (que) => `<section class="desk-panel"><p class="muted" style="padding:16px">Reading ${que}…</p></section>`;

  const avisoPanel = () => `${estado.ok
    ? `<p class="desk-panel-nota" style="color:#2c6b3f">${esc(estado.ok)}</p>`
    : ''}${estado.panelErr
    ? `<p class="desk-panel-nota" style="color:#a33">${esc(estado.panelErr)}</p>`
    : ''}`;


  const copiar = async (texto, boton) => {
    const etiqueta = boton.dataset.lbl || boton.textContent;
    let ok = false;
    try {
      await navigator.clipboard.writeText(texto);
      ok = true;
    } catch {
      // Sin permiso de portapapeles (navegador viejo o contexto no seguro): el método de siempre.
      const area = document.createElement('textarea');
      area.value = texto;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      area.remove();
    }
    boton.textContent = ok ? 'Copied' : 'Copy it by hand';
    setTimeout(() => { boton.textContent = etiqueta; }, 1600);
  };

  const ventasFiltradas = () => (estado.filtro === 'todos'
    ? ventas
    : ventas.filter((v) => v.estado === estado.filtro));

  const csv = () => {
    const filas = [['unit', 'reference', 'sale_aed', 'your_part_aed', 'pb', 'state', 'closed']];
    for (const v of ventas) {
      filas.push([v.unidad ?? '', v.referencia ?? '', v.base_aed ?? '', v.su_parte_aed ?? '', String(v.pb ?? ''), v.estado ?? '', String(v.fecha ?? '')]);
    }
    return filas.map((f) => f.map((c) => String(c).replace(/"/g, '""')).map((c) => `"${c}"`).join(',')).join('\n');
  };

  const descargar = () => {
    const blob = new Blob([csv()], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `blockestate-${codigo || 'creator'}-sales.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const balance = () => `
    <div class="desk-saldo">
      <div class="desk-saldo-fila">
        <div class="desk-bloque">
          <span>Available to withdraw</span>
          <b>${esc(p.pendiente_aed ?? 'AED 0.00')}</b>
          <i>statement issued, waiting for LNRE to pay</i>
        </div>
        <div class="desk-bloque">
          <span>Pending</span>
          <b>${esc(p.devengado_aed ?? 'AED 0.00')}</b>
          <i>sale closed, not yet in a statement</i>
        </div>
        <div class="desk-bloque">
          <span>Paid to date</span>
          <b>${esc(p.liberado_aed ?? 'AED 0.00')}</b>
          <i>with a payment reference</i>
        </div>
        <div class="desk-bloque">
          <span>Leads approved</span>
          <b>${esc(String(prog.leads_aprobados ?? 0))}</b>
          <i>${esc(money(prog.lead_fils ?? 0))} at 120 AED each, paid at the month close</i>
        </div>
        <div class="desk-bloque total">
          <span>Lifetime</span>
          <b>${esc(money(total))}</b>
          <i>${ventas.length} sale${ventas.length === 1 ? '' : 's'} ${conEquipo ? 'where you earned' : 'through ' + esc(codigo || 'your code')}</i>
        </div>
      </div>
      <p class="desk-pie" style="margin-top:10px"><button type="button" class="btn-ghost" id="bajar-extracto">Statement (PDF)</button></p>
      <p class="desk-pie">LNRE issues the statement by hand and pays it. Nothing is released before the account is approved and the person identified.${aprobado ? '' : ' <b>This account is not approved yet.</b>'}
        ${prog.pool_fils ? ` Pool so far: <b>${esc(money(prog.pool_fils))}</b>.` : ''}</p>
    </div>`;

  const barras = () => (!(d.historico ?? []).some((x) => x.fils > 0) ? '' : `
    <section class="desk-panel">
      <header>${ico('pulso', 15)}<h2>Last six months</h2><span class="muted">what each month has produced</span></header>
      <div class="desk-barras">
        ${(() => {
          const max = Math.max(...d.historico.map((x) => x.fils), 1);
          return d.historico.map((x) => `<div class="desk-barra">
            <span class="val">${x.fils ? esc(money(x.fils)) : ''}</span>
            <i style="height:${Math.max(3, Math.round((x.fils / max) * 90))}%" class="${x.fils ? 'on' : ''}"></i>
            <span class="mes">${new Date(x.mes + '-01T00:00:00Z').toLocaleString('en', { month: 'short' })}</span>
          </div>`).join('');
        })()}
      </div>
    </section>`);


  // Lo que trae su código y lo que ha firmado: sin los tres contratos, el código no paga.
  const CONTRATO = { ndc: 'LNRE · brokerage', blockestate: 'BlockEstate · platform', ustar: 'USTAR · marketing' };

  const trafico = () => {
    const t = d.trafico ?? { visitas_30d: 0, visitas_7d: 0, por_codigo: [] };
    const porCodigo = (t.por_codigo ?? []).map((x) => `${esc(x.codigo)} · ${x.visitas}`).join(' · ');
    return `
    <section class="desk-panel" style="margin-bottom:14px">
      <header>${ico('pulso', 15)}<h2>Your traffic</h2><span class="muted">last 30 days</span></header>
      <div class="desk-saldo-fila" style="grid-template-columns:repeat(3,minmax(0,1fr))">
        <div class="desk-bloque"><span>Visits</span><b>${t.visitas_30d}</b><i>${t.visitas_7d} in the last 7 days</i></div>
        <div class="desk-bloque"><span>What you promote</span><b>The platform</b><i>not one property: the marketplace</i></div>
        <div class="desk-bloque"><span>By code</span><b>${(t.por_codigo ?? []).length}</b><i>${porCodigo || 'no visits recorded yet'}</i></div>
      </div>
    </section>`;
  };

  const contratos = () => {
    const l = d.contratos ?? [];
    const firmados = l.filter((x) => x.estado === 'firmado').length;
    return `
    <section class="desk-panel" style="margin-bottom:14px">
      <header>${ico('sello', 15)}<h2>Your contracts</h2><span class="muted">${firmados} of 3 signed</span></header>
      <ul class="desk-aviso-lista">
        ${Object.entries(CONTRATO).map(([k, nombre]) => {
          const c = l.find((x) => x.actor === k);
          const texto = !c ? 'pending' : c.estado === 'firmado' ? `signed ${esc(c.firmado_en ?? '')}` : esc(c.estado);
          return `<li><b>${nombre}</b><span>${texto}</span></li>`;
        }).join('')}
      </ul>
      <p class="muted" style="font-size:12px;margin:8px 0 0">A code only pays once the three contracts are signed and the identity is approved.</p>
    </section>`;
  };

  const resumen = () => `
    ${balance()}
    ${trafico()}
    ${contratos()}
    ${d.bono ? `
    <div class="desk-saldo" style="margin-bottom:14px">
      <div class="desk-saldo-fila" style="grid-template-columns:repeat(2,minmax(0,1fr))">
        <div class="desk-bloque">
          <span>Leader bonus · 0.10 %</span>
          <b>${esc(money(d.bono.fils))}</b>
          <i>on top of the channel, never taken from your team</i>
        </div>
        <div class="desk-bloque total">
          <span>Until</span>
          <b>${esc(d.bono.hasta ?? '—')}</b>
          <i>${d.traido_por ? 'brought by ' + esc(d.traido_por) + ': they took a one-off bounty, never a cut of your team' : 'you came alone'}</i>
        </div>
      </div>
    </div>` : ''}
    ${barras()}
    <div class="desk-dos">
      <section class="desk-panel">
        <header>${ico('permiso', 15)}<h2>How you are paid</h2></header>
        <ul class="desk-aviso-lista">
          ${conEquipo
            ? `<li><b>1.00 % on your own code</b><span>every sale that quotes ${esc(codigo)}.</span></li>
               <li><b>0.20 % on each creator you brought</b><span>taken from their 1.00 %, not added on top.</span></li>
               ${esLider ? '<li><b>Plus 0.10 % for twelve months</b><span>on your own code, never from your team.</span></li>' : ''}`
            : `<li><b>You keep ${propio ? pct(propio.pb) : '1.00 %'}</b><span>of every sale through ${esc(codigo)}. The channel pays 1.00 % in total.</span></li>
               ${ajeno ? `<li><b>${pct(ajeno.pb)} goes to ${d.traido_por ? esc(d.traido_por) : 'who brought you'}</b><span>it is theirs, not deducted from you.</span></li>` : '<li><b>You came alone</b><span>the whole 1.00 % is yours.</span></li>'}`}
          <li><b>Paid by BlockEstate</b><span>out of the influencer channel, once LNRE approves the statement.</span></li>
        </ul>
      </section>

      <section class="desk-panel">
        <header>${ico('campana', 15)}<h2>What needs you</h2></header>
        <ul class="desk-aviso-lista">
          ${(d.falta_para_cobrar ?? []).map((f) => `<li><b>Missing</b><span>${esc(f)}</span></li>`).join('')
            || '<li><b>Nothing</b><span>Your account is ready and your sales are counted.</span></li>'}
          <li><b>Statement</b><span>Issued by LNRE by hand. You can ask about it at any time.</span></li>
        </ul>
        <div class="desk-acciones">
          <a class="btn-ghost" href="mailto:info@blockestate.ae?subject=${encodeURIComponent('Statement · ' + (codigo || nombre))}">Ask LNRE about a statement</a>
        </div>
      </section>
    </div>`;

  const ventasHTML = () => `
    <section class="desk-panel">
      <header>${ico('sello', 15)}<h2>${conEquipo ? 'Where your money comes from' : 'Your sales'}</h2>
        <span class="muted">${ventas.length} sale${ventas.length === 1 ? '' : 's'}</span></header>
      <div class="desk-filtros">
        ${[['todos', 'All'], ['devengada', 'Accrued'], ['pagadera', 'Pending payment'], ['pagada', 'Paid']]
          .map(([k, etiqueta]) => `<button type="button" class="chip${estado.filtro === k ? ' on' : ''}" data-filtro="${k}">${etiqueta}</button>`).join('')}
        <button type="button" class="chip" id="bajar-csv" style="margin-left:auto">Download CSV</button>
      </div>
      ${ventasFiltradas().length ? `<div class="tabla-wrap"><table class="tabla">
        <thead><tr><th>Unit</th><th>${conEquipo ? 'Source' : 'Sale'}</th><th>Your part</th><th>State</th><th>Closed</th></tr></thead>
        <tbody>${ventasFiltradas().map((v) => `<tr>
          <td>${esc(cap(v.unidad))}${v.referencia ? ' · <span class="muted">' + esc(v.referencia) + '</span>' : ''}</td>
          <td>${conEquipo
            ? (v.codigo_venta && v.codigo_venta !== codigo
              ? '<span class="pastilla neu">' + (esLider ? 'Team' : 'Override') + '</span> <span class="mono">' + esc(v.codigo_venta) + '</span>'
              : '<span class="pastilla ok">Your code</span>')
            : esc(v.base_aed)}</td>
          <td><b>${esc(v.su_parte_aed)}</b> <span class="muted">${pct(v.pb)}</span></td>
          <td><span class="pastilla ${TONO[v.estado] ?? 'neu'}">${esc(ESTADO[v.estado] ?? v.estado)}</span></td>
          <td>${esc(date(v.fecha))}</td>
        </tr>`).join('')}</tbody>
      </table></div>` : '<p class="muted" style="padding:14px 16px">No sale in this state.</p>'}
    </section>`;

  const equipoHTML = () => (!conEquipo ? '' : `
    <section class="desk-panel">
      <header>${ico('permiso', 15)}<h2>Your team</h2><span class="muted">the creators you brought, and what they earn you</span></header>
      <div class="desk-red">
        <div><span>Creators</span><b>${red?.creadores ?? 0}</b></div>
        <div><span>Sales in your team</span><b>${red?.ventas ?? 0}</b></div>
        <div><span>${esLider ? 'Your team share' : 'Your override'}</span><b>${esc(red?.tu_override_aed ?? 'AED 0.00')}</b><i>0.20 % of each of their sales</i></div>
      </div>
      ${(red?.equipo ?? []).length ? `<div class="tabla-wrap"><table class="tabla">
        <thead><tr><th>Creator</th><th>Code</th><th>KYC</th><th>Sales</th><th>Their commission</th><th>You earned</th></tr></thead>
        <tbody>${red.equipo.map((c) => `<tr>
          <td><b>${esc(c.nombre)}</b></td>
          <td><span class="mono">${esc(c.codigo)}</span></td>
          <td><span class="pastilla ${c.kyc_estado === 'aprobado' ? 'ok' : 'amb'}">${esc(KYC[c.kyc_estado] ?? 'pending')}</span></td>
          <td>${c.ventas}</td>
          <td>${esc(c.vendido_aed)}</td>
          <td><b>${esc(c.tu_override_aed)}</b></td>
        </tr>`).join('')}</tbody>
      </table></div>` : '<p class="muted" style="padding:14px 16px">You have not brought any creator yet. Give them your code when they sign up.</p>'}
      <p class="desk-pie">This 0.20 % sits inside the 1.00 % the channel pays: it is never charged on top of the creator.</p>
    </section>`);

  const pagosHTML = () => `
    <div class="desk-dos">
      <section class="desk-panel">
        <header>${ico('sello', 15)}<h2>How the money reaches you</h2></header>
        <ul class="desk-aviso-lista">
          <li><b>1 · Sale closes</b><span>the split is frozen, and your part shows as Pending.</span></li>
          <li><b>2 · LNRE issues the statement</b><span>by hand, at the close of the month. It becomes Available.</span></li>
          <li><b>3 · Payment</b><span>a bank transfer with a reference. It shows as Paid here.</span></li>
          <li><b>Identification</b><span>nothing moves before your KYC is approved. ${aprobado ? 'Yours is.' : 'Yours is not yet.'}</span></li>
        </ul>
        <div class="desk-acciones">
          <a class="btn-ghost" href="mailto:info@blockestate.ae?subject=${encodeURIComponent('Payment details · ' + (codigo || nombre))}">Send payment details to LNRE</a>
          <button type="button" class="btn-ghost" id="bajar-csv-2">Download sales CSV</button>
        </div>
      </section>
      <section class="desk-panel">
        <header>${ico('campana', 15)}<h2>Statements</h2></header>
        <p class="muted" style="padding:14px 16px">No statement yet. When LNRE issues one it will appear here, with its amount and its reference.</p>
      </section>
    </div>`;

  /* ---- Messages: the line to USTAR and BlockEstate, inside the desk ---- */
  const mensajesHTML = () => {
    const ib = estado.inbox;
    if (!ib) return cargando('your messages');
    const msgs = ib.mensajes ?? [];
    const hilo = msgs.length
      ? `<ul class="msg-hilo">${msgs.map((m) => `
          <li class="msg${m.de === 'creador' ? ' msg-mio' : ''}">
            <div class="msg-cab">
              <b>${esc(m.de_nombre)}</b>
              <span class="muted">${fechaHora(m.creada_en)}${m.codigo ? ` · code ${esc(m.codigo)}` : ''}</span>
            </div>
            <span class="msg-asunto">${esc(m.asunto)}</span>
            <p class="msg-cuerpo">${esc(m.cuerpo)}</p>
            ${(m.adjuntos ?? []).length
              ? `<p class="msg-adj">${m.adjuntos.map((a) => `<a href="${esc(a.ruta)}" target="_blank" rel="noopener">${esc(a.nombre)}</a>`).join(' · ')}</p>`
              : ''}
          </li>`).join('')}</ul>`
      : `<p class="muted" style="padding:16px">Nothing yet. When USTAR or BlockEstate writes to you, it appears here.</p>`;

    return `
      ${avisoPanel()}
      <section class="desk-panel">
        <header>${ico('campana', 15)}<h2>Messages</h2>
          <span class="muted" style="margin-left:auto">${msgs.length ? `${msgs.length} in the thread` : 'no messages'}</span>
        </header>
        <p class="desk-panel-nota">USTAR and BlockEstate write here. Your reply lands in the same thread the agency already reads.</p>
        ${hilo}
      </section>
      <section class="desk-panel">
        <header>${ico('pluma', 15)}<h2>Write to USTAR and BlockEstate</h2></header>
        <div class="dev-form" style="padding:16px">
          <label class="cuenta-lab">Your message
            <textarea id="msg-cuerpo" rows="4" maxlength="4000" placeholder="Ask about a statement, a sale, a campaign…"></textarea>
          </label>
          <div class="desk-acciones">
            <button type="button" class="btn-primario" id="msg-enviar"${estado.ocupado ? ' disabled' : ''}>Send message</button>
          </div>
        </div>
      </section>`;
  };

  /* ---- Wallet: what is there, where it goes, and the 72 hour withdrawal ---- */
  const carteraHTML = () => {
    const c = estado.cuenta;
    if (!c) return cargando('your wallet');
    const s = c.saldo;
    const b = c.perfil.billetera;
    const retiros = c.retiros ?? [];
    const falta = c.falta_para_retirar ?? [];

    const filas = retiros.length
      ? retiros.map((r) => `
          <tr>
            <td class="num">${esc(r.monto_aed)}</td>
            <td><b>${esc(r.red)}</b><br><small class="muted">${esc(corta(r.billetera, 12))}</small></td>
            <td>${fecha(r.solicitado_en)}</td>
            <td>${r.estado === 'pagado' ? `paid ${fecha(r.pagado_en)}`
              : r.estado === 'rechazado' ? `<span class="muted">${esc(r.motivo ?? 'rejected')}</span>`
                : r.horas_restantes > 0 ? `in ${r.horas_restantes} h` : 'ready'}</td>
            <td><span class="pastilla ${r.estado === 'pagado' ? 'ok' : r.estado === 'rechazado' ? 'amb' : 'neu'}">${esc(r.estado)}</span></td>
            <td><small class="muted">${esc(r.referencia ?? '—')}</small></td>
          </tr>`).join('')
      : '<tr><td colspan="6" class="muted" style="padding:14px 16px">No withdrawal asked for yet.</td></tr>';

    return `
      ${avisoPanel()}
      <div class="desk-saldo">
        <div class="desk-saldo-fila">
          <div class="desk-bloque total">
            <span>Available to withdraw</span>
            <b>${esc(s.disponible_aed)}</b>
            <small>in a statement, waiting for the money</small>
          </div>
          <div class="desk-bloque">
            <span>Pending</span>
            <b>${esc(s.pendiente_aed)}</b>
            <small>sale closed, not yet in a statement</small>
          </div>
          <div class="desk-bloque">
            <span>In flight</span>
            <b>${esc(s.comprometido_aed)}</b>
            <small>asked for, not yet in your wallet</small>
          </div>
          <div class="desk-bloque">
            <span>Paid to date</span>
            <b>${esc(s.pagado_aed)}</b>
            <small>with a payment reference</small>
          </div>
        </div>
      </div>

      <section class="desk-panel">
        <header>${ico('banco', 15)}<h2>Your crypto wallet</h2>
          ${b ? '<span class="pastilla ok" style="margin-left:auto">saved</span>' : '<span class="pastilla amb" style="margin-left:auto">not set</span>'}
        </header>
        <p class="desk-panel-nota">The address the money is sent to. Changing it only affects what you ask for next: a request already made keeps the address it was made with.</p>
        <div class="dev-form" style="padding:16px">
          <div class="cuenta-par">
            <label class="cuenta-lab">Network
              <select id="billetera-red">
                ${(c.redes ?? []).map((r) => `<option value="${esc(r)}"${b?.red === r ? ' selected' : ''}>${esc(r)}</option>`).join('')}
              </select>
            </label>
            <label class="cuenta-lab">Holder <span class="muted">(as the exchange sees it)</span>
              <input id="billetera-titular" type="text" maxlength="120" value="${esc(b?.titular ?? c.perfil.nombre ?? '')}">
            </label>
          </div>
          <label class="cuenta-lab">Address
            <input id="billetera-dir" type="text" spellcheck="false" autocomplete="off" placeholder="${b ? '' : 'the address of your wallet'}" value="${esc(b?.direccion ?? '')}">
          </label>
          <div class="desk-acciones">
            <button type="button" class="btn-primario" id="billetera-guardar"${estado.ocupado ? ' disabled' : ''}>Save wallet</button>
          </div>
        </div>
      </section>

      <section class="desk-panel">
        <header>${ico('llave', 15)}<h2>Withdraw</h2>
          <span class="muted" style="margin-left:auto">${c.horas_efectivo} h to land · minimum ${esc(c.minimo_aed)}</span>
        </header>
        ${c.puede_retirar
          ? `<div class="dev-form" style="padding:16px">
              <label class="cuenta-lab">Amount in AED
                <input id="retiro-monto" type="number" min="${Number(c.minimo_fils) / 100}" step="0.01" placeholder="0.00">
              </label>
              <p class="desk-panel-nota" style="padding-left:0">It will be sent to <b>${esc(b.red)}</b> · <code>${esc(corta(b.direccion, 14))}</code>.</p>
              <div class="desk-acciones">
                <button type="button" class="btn-primario" id="retiro-pedir"${estado.ocupado ? ' disabled' : ''}>Request withdrawal</button>
              </div>
            </div>`
          : `<div style="padding:16px">
              <p style="margin:0 0 10px"><b>You cannot withdraw yet.</b> Still missing:</p>
              <ul class="cuenta-falta">${falta.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
              <div class="desk-acciones">
                ${c.perfil.kyc_estado !== 'aprobado' ? '<button type="button" class="btn-ghost" id="ir-perfil">Go to Profile &amp; KYC</button>' : ''}
                ${!b ? '<button type="button" class="btn-ghost" id="ir-billetera">Add your wallet</button>' : ''}
              </div>
            </div>`}
      </section>

      <section class="desk-panel">
        <header>${ico('descarga', 15)}<h2>Your withdrawals</h2></header>
        <div class="desk-tablas">
          <table class="tabla">
            <thead><tr><th>Amount</th><th>Wallet</th><th>Asked</th><th>Effective</th><th>State</th><th>Reference</th></tr></thead>
            <tbody>${filas}</tbody>
          </table>
        </div>
      </section>`;
  };

  /* ---- Profile: the face, the data, and the KYC LNRE reviews ---- */
  const perfilHTML = () => {
    const c = estado.cuenta;
    if (!c) return cargando('your profile');
    const p = c.perfil;
    const k = c.kyc;
    const estadoKyc = p.kyc_estado === 'aprobado' ? 'ok' : k?.estado === 'pendiente' ? 'neu' : 'amb';
    const etiquetaKyc = p.kyc_estado === 'aprobado' ? 'KYC approved'
      : k?.estado === 'pendiente' ? 'under review by LNRE'
        : k?.estado === 'rechazado' ? 'needs a fix' : 'not sent';

    const iniciales = (p.nombre ?? '')
      .split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();

    const historial = (c.kyc_historial ?? []).length > 1
      ? `<section class="desk-panel">
           <header>${ico('fecha', 15)}<h2>Your submissions</h2></header>
           <div class="desk-tablas"><table class="tabla">
             <thead><tr><th>Sent</th><th>State</th><th>LNRE said</th></tr></thead>
             <tbody>${c.kyc_historial.map((h) => `<tr><td>${fecha(h.creada_en)}</td>
               <td><span class="pastilla ${h.estado === 'aprobado' ? 'ok' : h.estado === 'pendiente' ? 'neu' : 'amb'}">${esc(h.estado)}</span></td>
               <td>${esc(h.motivo ?? '—')}</td></tr>`).join('')}</tbody>
           </table></div>
         </section>`
      : '';

    return `
      ${avisoPanel()}
      <section class="desk-panel">
        <header>${ico('permiso', 15)}<h2>Identification</h2>
          <span class="pastilla ${estadoKyc}" style="margin-left:auto">${etiquetaKyc}</span>
        </header>
        ${k?.estado === 'rechazado' && k.motivo
          ? `<p class="desk-panel-nota" style="color:#a33">LNRE asked for a fix: ${esc(k.motivo)}</p>` : ''}
        ${k?.estado === 'pendiente'
          ? `<p class="desk-panel-nota">Sent ${fecha(k.creada_en)}. LNRE reviews it by hand; you are told here when they decide.</p>` : ''}

        <div class="cuenta-ficha">
          <div class="cuenta-cara">
            ${p.foto_url
              ? `<img src="${esc(p.foto_url)}" alt="${esc(p.nombre)}">`
              : `<span>${esc(iniciales || 'AR')}</span>`}
            <label class="cuenta-foto">Change photo
              <input id="foto-input" type="file" accept="image/png,image/jpeg" hidden>
            </label>
          </div>
          <div>
            <h3 style="margin:0 0 4px">${esc(p.nombre)}</h3>
            <p class="muted" style="margin:0">${esc(p.correo ?? '')}${p.telefono ? ` · ${esc(p.telefono)}` : ''}</p>
            <p class="muted" style="margin:6px 0 0">${p.direccion ? esc(p.direccion) + ', ' : ''}${esc(p.ciudad ?? '')}${p.pais_residencia ? ', ' + esc(p.pais_residencia) : ''}</p>
          </div>
        </div>
      </section>

      <section class="desk-panel">
        <header>${ico('pluma', 15)}<h2>Your data</h2>
          <span class="muted" style="margin-left:auto">LNRE reviews every change</span>
        </header>
        <div class="dev-form" style="padding:16px">
          <div class="cuenta-par">
            <label class="cuenta-lab">Legal name
              <input id="kyc-nombre" type="text" maxlength="120" value="${esc(k?.nombre_legal ?? p.nombre ?? '')}">
            </label>
            <label class="cuenta-lab">Date of birth
              <input id="kyc-nacimiento" type="date" value="${esc(p.fecha_nacimiento ?? '')}">
            </label>
          </div>
          <div class="cuenta-par">
            <label class="cuenta-lab">Phone
              <input id="kyc-telefono" type="text" maxlength="40" value="${esc(p.telefono ?? '')}">
            </label>
            <label class="cuenta-lab">Country
              <input id="kyc-pais" type="text" maxlength="2" placeholder="AE" value="${esc(p.pais_residencia ?? 'AE')}">
            </label>
          </div>
          <label class="cuenta-lab">Address
            <input id="kyc-dir" type="text" maxlength="200" value="${esc(p.direccion ?? '')}">
          </label>
          <label class="cuenta-lab">City
            <input id="kyc-ciudad" type="text" maxlength="80" value="${esc(p.ciudad ?? '')}">
          </label>
          <div class="cuenta-par">
            <label class="cuenta-lab">Document
              <select id="kyc-tipo">
                ${[['passport', 'Passport'], ['emirates_id', 'Emirates ID'], ['national_id', 'National ID']]
                  .map(([v, t]) => `<option value="${v}"${p.documento_tipo === v ? ' selected' : ''}>${t}</option>`).join('')}
              </select>
            </label>
            <label class="cuenta-lab">Number
              <input id="kyc-numero" type="text" maxlength="40" value="${esc(p.documento_numero ?? '')}">
            </label>
          </div>
          <label class="cuenta-lab">Scan of the document <span class="muted">(photo or PDF picture)</span>
            <input id="kyc-doc" type="file" accept="image/png,image/jpeg">
          </label>
          <p class="muted" id="kyc-doc-estado" style="margin:0">${p.documento_numero ? 'You can send the same document again if it changed.' : 'Upload the page with your photograph and number.'}</p>
          <div class="desk-acciones">
            <button type="button" class="btn-primario" id="kyc-enviar"${estado.ocupado ? ' disabled' : ''}>${k?.estado === 'pendiente' ? 'Send it again' : 'Send to LNRE'}</button>
          </div>
        </div>
      </section>
      ${historial}`;
  };

  const contenido = () => (estado.tab === 'ventas' ? ventasHTML()
    : estado.tab === 'equipo' ? equipoHTML()
      : estado.tab === 'pagos' ? pagosHTML()
        : estado.tab === 'mensajes' ? mensajesHTML()
          : estado.tab === 'cartera' ? carteraHTML()
            : estado.tab === 'perfil' ? perfilHTML()
              : resumen());

  const render = () => {
    view().innerHTML = `
      <div class="wrap">
        <div class="desk-head">
          <div class="desk-quien">
            ${logoHtml(nombre, null, false, true)}
            <div>
              <span class="dev-nav-lab">${rol}</span>
              <h1>${esc(nombre)}</h1>
              <p class="muted">${codigo ? 'your code <b>' + esc(codigo) + '</b>' : 'no code yet'}</p>
            </div>
          </div>
          <div class="desk-sellos">
            <span class="pastilla ${aprobado ? 'ok' : 'amb'}">${aprobado ? 'KYC approved' : 'KYC ' + esc(kyc ?? 'pending')}</span>
            ${esLider ? '<span class="pastilla neu">Same rank</span>' : esPartner ? '<span class="pastilla neu">Bringing creators</span>' : ''}
            ${codigo ? '<button type="button" class="btn-ghost" id="copiar-code" data-lbl="Copy code">Copy code</button>' : ''}
            ${link ? '<button type="button" class="btn-primario" id="copiar-link" data-lbl="Copy referral link">Copy referral link</button>' : ''}
          </div>
        </div>

        <nav class="desk-tabs" role="tablist">
          ${[['overview', 'Overview'], ['ventas', 'Sales'], ['equipo', 'Team'], ['pagos', 'Payouts'],
            ['mensajes', `Messages${estado.inbox?.sin_leer ? ` · ${estado.inbox.sin_leer}` : ''}`],
            ['cartera', 'Wallet'], ['perfil', 'Profile & KYC']]
            .filter(([k]) => k !== 'equipo' || conEquipo)
            .map(([k, etiqueta]) => `<button type="button" class="desk-tab${estado.tab === k ? ' on' : ''}" data-tab="${k}" role="tab">${etiqueta}</button>`).join('')}
        </nav>

        ${contenido()}

        <p class="desk-reglas">Cannot: ${(d.lo_que_no_puede ?? []).map((x) => esc(x)).join(' · ')}.</p>
      </div>`;

    // pestañas
    view().querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', async () => {
      estado.tab = b.dataset.tab;
      estado.ok = '';
      estado.panelErr = '';
      // The three account tabs read before they draw: a wallet that shows yesterday's balance is
      // worse than one that takes half a second longer to appear.
      if ((estado.tab === 'cartera' || estado.tab === 'perfil') && !estado.cuenta) await cargarCuenta();
      if (estado.tab === 'mensajes') await cargarMensajes();
      render();
    }));

    // --- Messages: one composer, one thread
    const enviarMsg = view().querySelector('#msg-enviar');
    if (enviarMsg) enviarMsg.addEventListener('click', async () => {
      const cuerpo = view().querySelector('#msg-cuerpo')?.value.trim() ?? '';
      if (!cuerpo) {
        estado.panelErr = 'Write the message first.';
        render();
        return;
      }
      estado.ocupado = true;
      enviarMsg.disabled = true;
      enviarMsg.textContent = 'Sending…';
      try {
        await api.creadorResponder({ cuerpo });
        await cargarMensajes();
        estado.ok = 'Sent. It is in the thread USTAR already reads.';
      } catch (e) {
        estado.panelErr = e?.message ?? 'The message did not go.';
      } finally {
        estado.ocupado = false;
        render();
      }
    });

    // --- Wallet: the address, then the money
    const guardarB = view().querySelector('#billetera-guardar');
    if (guardarB) guardarB.addEventListener('click', async () => {
      const direccion = view().querySelector('#billetera-dir')?.value.trim() ?? '';
      const red = view().querySelector('#billetera-red')?.value ?? '';
      const titular = view().querySelector('#billetera-titular')?.value.trim() ?? '';
      estado.ocupado = true;
      guardarB.disabled = true;
      guardarB.textContent = 'Saving…';
      try {
        await api.creadorBilletera({ direccion, red, titular });
        await cargarCuenta();
        estado.ok = 'Wallet saved. The next withdrawal goes there.';
      } catch (e) {
        estado.panelErr = e?.message ?? 'The wallet was not saved.';
      } finally {
        estado.ocupado = false;
        render();
      }
    });

    const pedirR = view().querySelector('#retiro-pedir');
    if (pedirR) pedirR.addEventListener('click', async () => {
      const aed = Number(view().querySelector('#retiro-monto')?.value ?? 0);
      if (!(aed > 0)) {
        estado.panelErr = 'Write the amount in AED.';
        render();
        return;
      }
      estado.ocupado = true;
      pedirR.disabled = true;
      pedirR.textContent = 'Requesting…';
      try {
        const r = await api.creadorRetiro({ monto_fils: Math.round(aed * 100) });
        await cargarCuenta();
        estado.ok = `Withdrawal of ${r.monto_aed} requested. It lands in your wallet in ${r.horas} h.`;
      } catch (e) {
        estado.panelErr = e?.message ?? 'The withdrawal was not requested.';
      } finally {
        estado.ocupado = false;
        render();
      }
    });

    ['#ir-perfil', '#ir-billetera'].forEach((sel) => {
      const b = view().querySelector(sel);
      if (b) b.addEventListener('click', () => {
        estado.tab = sel === '#ir-perfil' ? 'perfil' : 'cartera';
        estado.panelErr = '';
        render();
      });
    });

    // --- Profile: the face, then the case
    const fotoInput = view().querySelector('#foto-input');
    if (fotoInput) fotoInput.addEventListener('change', async () => {
      const f = fotoInput.files?.[0];
      if (!f) return;
      try {
        const up = await api.subirImagen(f);
        await api.creadorFoto(up.url);
        await cargarCuenta();
        estado.ok = 'Photo updated.';
      } catch (e) {
        estado.panelErr = e?.message ?? 'The photo did not upload.';
      }
      render();
    });

    const docInput = view().querySelector('#kyc-doc');
    if (docInput) docInput.addEventListener('change', async () => {
      const f = docInput.files?.[0];
      if (!f) return;
      const etiqueta = view().querySelector('#kyc-doc-estado');
      try {
        if (etiqueta) etiqueta.textContent = 'Uploading the document…';
        const up = await api.subirImagen(f);
        estado.docUrl = up.url;
        if (etiqueta) etiqueta.textContent = 'Document uploaded. Send it to LNRE below.';
      } catch (e) {
        estado.panelErr = e?.message ?? 'The document did not upload.';
        render();
      }
    });

    const enviarKyc = view().querySelector('#kyc-enviar');
    if (enviarKyc) enviarKyc.addEventListener('click', async () => {
      const val = (sel) => view().querySelector(sel)?.value.trim() ?? '';
      const cuerpo = {
        nombre_legal: val('#kyc-nombre'),
        fecha_nacimiento: val('#kyc-nacimiento') || null,
        telefono: val('#kyc-telefono') || null,
        direccion: val('#kyc-dir'),
        ciudad: val('#kyc-ciudad'),
        pais_residencia: val('#kyc-pais').toUpperCase(),
        documento_tipo: val('#kyc-tipo'),
        documento_numero: val('#kyc-numero'),
        foto_url: estado.cuenta?.perfil?.foto_url ?? null,
        documento_url: estado.docUrl,
      };
      const falta = ['nombre_legal', 'direccion', 'ciudad', 'pais_residencia', 'documento_numero']
        .filter((k) => !cuerpo[k]);
      if (falta.length) {
        estado.panelErr = `Missing: ${falta.join(', ')}.`;
        render();
        return;
      }
      estado.ocupado = true;
      enviarKyc.disabled = true;
      enviarKyc.textContent = 'Sending…';
      try {
        await api.creadorKyc(cuerpo);
        await cargarCuenta();
        estado.docUrl = null;
        estado.ok = 'Sent to LNRE. You keep working while they review it; withdrawals unlock when they approve.';
      } catch (e) {
        estado.panelErr = e?.message ?? 'The identification was not sent.';
      } finally {
        estado.ocupado = false;
        render();
      }
    });
    // copiar
    const cl = view().querySelector('#copiar-link');
    if (cl) cl.addEventListener('click', () => copiar(link, cl));
    const cc = view().querySelector('#copiar-code');
    if (cc) cc.addEventListener('click', () => copiar(codigo, cc));
    // filtros y descarga
    view().querySelectorAll('[data-filtro]').forEach((b) => b.addEventListener('click', () => {
      estado.filtro = b.dataset.filtro;
      render();
    }));
    ['#bajar-csv', '#bajar-csv-2'].forEach((sel) => {
      const b = view().querySelector(sel);
      if (b) b.addEventListener('click', descargar);
    });
    // El extracto llega del servidor como PDF, con el nombre de la fecha.
    const pdf = view().querySelector('#bajar-extracto');
    if (pdf) pdf.addEventListener('click', async () => {
      pdf.disabled = true;
      try {
        const blob = await api.creatorStatementPdf();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `blockestate-statement-${new Date().toISOString().slice(0, 10)}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      } catch (e) {
        pdf.textContent = 'Not available';
        void e;
      } finally {
        pdf.disabled = false;
      }
    });
  };

  render();
}
