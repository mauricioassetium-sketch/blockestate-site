/** The API client: one place that knows the routes, the token and the errors. */
import { API_BASE } from './config.js';
import { store } from './store.js';

export class ApiError extends Error {
  constructor(status, codigo, mensaje) {
    super(mensaje || codigo || `HTTP ${status}`);
    this.status = status;
    this.codigo = codigo;
  }
}

async function req(method, path, { body, auth = true } = {}) {
  const headers = {};
  // A form with files carries no content-type by hand: the browser writes it with the boundary, and
  // writing it here would leave the file unnamed on the other side.
  const esForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !esForm) headers['content-type'] = 'application/json';
  const token = store.token();
  if (auth && token) headers.authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers,
      // A desk that reads the same book after a payout must not be handed yesterday's copy: without
      // this the browser is free to answer a repeating GET from its cache and the screen lies.
      cache: 'no-store',
      body: body === undefined ? undefined : (esForm ? body : JSON.stringify(body)),
    });
  } catch {
    throw new ApiError(0, 'sin_red', 'No connection with the marketplace. Check the network and try again.');
  }

  if (res.status === 204) return null;
  const texto = await res.text();
  let data = null;
  try { data = texto ? JSON.parse(texto) : null; } catch { data = { mensaje: texto.slice(0, 200) }; }

  if (!res.ok) {
    const err = new ApiError(res.status, data?.codigo, data?.mensaje);
    // A session that expired is dropped here, once, instead of in every view.
    if (res.status === 401 && auth) store.clear();
    throw err;
  }
  return data;
}

const qs = (obj) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(obj ?? {})) {
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) continue;
    p.set(k, Array.isArray(v) ? v.join(',') : String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : '';
};

/**
 * La dirección de un medio que sirve la propia plataforma.
 *
 * Las subidas vuelven como ruta (`/uploads/…`). Una ruta relativa dentro del
 * portal apuntaría al sitio que sirve la página —otro origen, y en producción
 * otro host— así que se le pone delante la base de la API. Una dirección absoluta
 * se respeta tal cual.
 */
export function urlDeMedio(u) {
  if (!u) return '';
  // Solo se le pone delante la base de la API cuando es una RUTA de la plataforma (`/uploads/…`).
  // Un `data:` —la vista previa lleva los medios dentro del propio fichero— y una dirección
  // absoluta se dejan tal cual: anteponerle el dominio a un `data:` lo rompe, y sin decirlo.
  return u.startsWith('/') ? API_BASE + u : u;
}

export const api = {
  // public catalogue
  search: (filtros) => req('GET', `/catalog/search${qs(filtros)}`, { auth: false }),
  // The three books of the catalogue with their live stock, for the search menu.
  verticales: () => req('GET', '/catalog/verticals', { auth: false }),
  // Resale: fichas publicadas de propietario. La pestaña se esconde si no hay ninguna.
  resale: (filtros) => req('GET', `/catalog/resale${qs(filtros)}`, { auth: false }),
  resaleCount: () => req('GET', '/catalog/resale/count', { auth: false }),
  project: (id) => req('GET', `/catalog/projects/${id}`, { auth: false }),
  projects: (filtros) => req('GET', `/catalog/projects${qs(filtros)}`, { auth: false }),
  unit: (id) => req('GET', `/catalog/units/${id}`, { auth: false }),
  media: (id) => req('GET', `/catalog/units/${id}/media`, { auth: false }),
  priceMap: (filtros = {}) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(filtros)) if (v !== '' && v !== undefined && v !== null) q.set(k, v);
    const s = q.toString();
    return req('GET', `/catalog/price-map${s ? `?${s}` : ''}`, { auth: false });
  },
  // The report behind the Verysset badge, and what the asset's twin reads.
  twin: (id) => req('GET', `/catalog/units/${id}/twin`, { auth: false }),
  // El avance de las obras: lo que el promotor declara cada mes y lo que alguien fue a inspeccionar.
  // Son dos cosas distintas y viajan separadas (BR-008).
  proyectoAvance: (id) => req('GET', `/projects/${id}/progress`, { auth: false }),
  devDeclararAvance: (id, body) => req('POST', `/projects/${id}/progress`, { body }),
  // La sala de prensa: lo que la mesa ha publicado, y una noticia por su dirección. Público y sin
  // sesión: lo que no está publicado no lo devuelve la API, así que aquí no hay nada que esconder.
  noticias: (qs = '') => req('GET', `/news${qs}`, { auth: false }),
  noticia: (slug) => req('GET', `/news/${encodeURIComponent(slug)}`, { auth: false }),
  // The developer's portal: the organisation, its inventory and its book. Every one of these is
  // scoped to the organisation of the session by the API, never by this layer.
  devMe: () => req('GET', '/me/developer'),
  creadorMe: () => req('GET', '/me/creator'),
  // The creator's own account: the wallet they are paid into, the identity LNRE reviews, and the
  // withdrawal that lands 72 hours after it is asked for.
  creadorCuenta: () => req('GET', '/me/creator/account'),
  creadorBilletera: (body) => req('PUT', '/me/creator/wallet', { body }),
  creadorKyc: (body) => req('POST', '/me/creator/kyc', { body }),
  creadorFoto: (url) => req('POST', '/me/creator/photo', { body: { url } }),
  creadorMensajes: () => req('GET', '/me/creator/messages'),
  creadorResponder: (body) => req('POST', '/me/creator/messages', { body }),
  creadorRetiro: (body) => req('POST', '/me/creator/withdrawals', { body }),
  devUnits: (filtros) => req('GET', `/me/units${qs(filtros)}`),
  devProjects: () => req('GET', '/me/projects'),
  devSales: (filtros) => req('GET', `/me/sales${qs(filtros)}`),
  devMarketing: () => req('GET', '/me/marketing'),
  // El extracto llega como fichero: se pide aparte porque no es JSON.
  creatorStatementPdf: async () => {
    const res = await fetch(`${API_BASE}/creator/statement.pdf`, {
      headers: { authorization: `Bearer ${store.token()}` },
    });
    if (!res.ok) throw new ApiError(res.status, 'no_pdf', 'The statement is not available');
    return res.blob();
  },
  devSale: (id) => req('GET', `/me/sales/${id}`),
  // The developer's own work: what they put up for sale, what is verified, and who sells for them.
  // The API scopes every one of these to the session's organisation; the permissions decide which
  // of them a contributor may use.
  devReferrals: () => req('GET', '/referrals'),
  devReferralCreate: (body) => req('POST', '/referrals', { body }),
  devProjectCreate: (body) => req('POST', '/projects', { body }),
  devUnitCreate: (proyectoId, body) => req('POST', `/projects/${proyectoId}/units`, { body }),
  // Dónde está la vivienda: ponerla o corregirla. Sin ella el anuncio no se puede enviar a revisión,
  // así que tiene que haber una puerta para ponerla — y para arreglar un número mal tecleado.
  devSetLocation: (unidadId, body) => req('PUT', `/units/${unidadId}/location`, { body }),
  devListing: (id) => req('GET', `/listings/${id}`),
  devListingCreate: (body) => req('POST', '/listings', { body }),
  devListingMedia: (id, body) => req('POST', `/listings/${id}/media`, { body }),
  devListingSubmit: (id) => req('POST', `/listings/${id}/submit`),
  // A photo goes to the public store, the buyer sees it, and so does Verysset. A paper goes to the
  // documents, which are private and reached only through the API.
  subirImagen: (archivo) => {
    const fd = new FormData();
    fd.append('archivo', archivo);
    return req('POST', '/uploads/image', { body: fd });
  },
  // El vídeo entra por la misma puerta que la imagen, un escalón más arriba: mismo control, misma
  // validación por los bytes. La ruta existirá cuando exista en el backend, y hasta entonces esta
  // llamada falla y el proyecto se crea sin vídeo, que es lo que se le dice al usuario.
  subirVideo: (archivo) => {
    const fd = new FormData();
    fd.append('archivo', archivo);
    return req('POST', '/uploads/video', { body: fd });
  },
  subirDocumento: (archivo, meta) => {
    const fd = new FormData();
    fd.append('archivo', archivo);
    for (const [k, v] of Object.entries(meta ?? {})) if (v) fd.append(k, String(v));
    return req('POST', '/documents/upload', { body: fd });
  },
  // The construction side: what each channel costs the developer, the panel of agencies that sells
  // for it, the agency's own book, the broker's book inside that agency, and LNRE's network console.
  // Every one of them is scoped by the session on the server.
  // Verysset from the developer's side: the device in the flat, the visits and what each costs.
  devVerysset: () => req('GET', '/me/developer/verysset'),
  devVisita: (body) => req('POST', '/me/developer/verysset/visits', { body }),
  devVisitaCancelar: (id) => req('DELETE', `/me/developer/verysset/visits/${id}`),
  // The volume calculator asks the API and prints the answer: one ladder, one set of numbers.
  devCotizacion: (concepto, unidades) =>
    req('GET', `/me/developer/verysset/quote?concepto=${encodeURIComponent(concepto)}&unidades=${Number(unidades)}`),
  devChannels: () => req('GET', '/me/developer/channels'),
  devAgencies: () => req('GET', '/me/developer/agencies'),
  devAgencyAdd: (body) => req('POST', '/me/developer/agencies', { body }),
  devAgencyUpdate: (id, body) => req('PATCH', `/me/developer/agencies/${id}`, { body }),
  devAgencyArchive: (id) => req('DELETE', `/me/developer/agencies/${id}`),
  agencyMe: () => req('GET', '/me/agency'),
  // The rest of the seat: the sale with its steps and whoever carried it, the projects it may put in
  // front of a client with their links and terms, and the wallet where brokers and creators get paid.
  agencySales: () => req('GET', '/me/agency/sales'),
  agencyProjects: () => req('GET', '/me/agency/projects'),
  agencyProjectLink: (id) => req('POST', `/me/agency/projects/${id}/link`),
  agencyProjectUnlink: (id) => req('DELETE', `/me/agency/projects/${id}/link`),
  agencyWallet: () => req('GET', '/me/agency/wallet'),
  agencyPayout: (body) => req('POST', '/me/agency/payouts', { body }),
  agencyPayoutSettle: (id) => req('POST', `/me/agency/payouts/${id}/settle`),
  agencyPayoutCancel: (id) => req('POST', `/me/agency/payouts/${id}/cancel`),
  agencyBrokerAdd: (body) => req('POST', '/me/agency/brokers', { body }),
  agencyBrokerPatch: (id, body) => req('PATCH', `/me/agency/brokers/${id}`, { body }),
  agencyProjectView: (token) => req('GET', `/public/agency-projects/${encodeURIComponent(token)}`, { auth: false }),
  brokerMe: () => req('GET', '/me/broker'),
  ndcMe: () => req('GET', '/me/ndc'),
  // The four pages of the network console: the creators who sign with it, the leads it produces,
  // the money and the inventory it carries.
  ndcCreators: () => req('GET', '/me/ndc/creators'),
  ndcSignContract: (id, body) => req('POST', `/me/ndc/creators/${id}/contract`, { body }),
  ndcLeads: () => req('GET', '/me/ndc/leads'),
  ndcKyc: () => req('GET', '/me/ndc/kyc'),
  // The creator's identity and their money, from LNRE's side of the desk.
  ndcCreadoresCola: () => req('GET', '/me/ndc/creators/queue'),
  ndcKycCreador: (id, body) => req('POST', `/me/ndc/creators/kyc/${id}/decision`, { body }),
  ndcRetiroCreador: (id, body) => req('POST', `/me/ndc/creators/withdrawals/${id}/decision`, { body }),
  ndcMensajeCreador: (id, body) => req('POST', `/me/ndc/creators/${id}/messages`, { body }),
  ndcWallet: () => req('GET', '/me/ndc/wallet'),
  ndcProjects: () => req('GET', '/me/ndc/projects'),
  ndcProjectAdd: (body) => req('POST', '/me/ndc/projects', { body }),
  ndcUnitAdd: (id, body) => req('POST', `/me/ndc/projects/${id}/units`, { body }),
  // The links that open a desk: one use, a deadline and an issuer. The public pair is what the
  // person who receives the link sees before they have an account.
  invites: () => req('GET', '/invites'),
  inviteCreate: (body) => req('POST', '/invites', { body }),
  inviteRevoke: (id) => req('POST', `/invites/${id}/revoke`),
  inviteView: (token) => req('GET', `/public/invites/${encodeURIComponent(token)}`, { auth: false }),
  inviteAccept: (token, body) => req('POST', `/public/invites/${encodeURIComponent(token)}/accept`, { body, auth: false }),

  // The rail: the developers with published stock and the significant projects.
  developers: () => req('GET', '/catalog/developers', { auth: false }),
  // The referral code: public, and it says who brought the buyer.
  referral: (codigo) => req('GET', `/referrals/${encodeURIComponent(codigo)}`, { auth: false }),

  // session
  login: (email, contrasena) => req('POST', '/auth/login', { body: { email, contrasena }, auth: false }),
  register: (body) => req('POST', '/auth/register', { body, auth: false }),
  mfaVerify: (sesion, codigo) => req('POST', '/auth/mfa/verify', { body: { sesion, codigo }, auth: false }),
  session: () => req('GET', '/auth/session'),

  // the buyer's own
  favorites: () => req('GET', '/me/favorites'),
  addFavorite: (unidad_id) => req('POST', '/me/favorites', { body: { unidad_id } }),
  removeFavorite: (unidad_id) => req('DELETE', `/me/favorites/${unidad_id}`),
  buyerMe: () => req('GET', '/me/buyer'),
  portfolio: () => req('GET', '/me/portfolio'),
  purchase: (id) => req('GET', `/me/portfolio/${id}`),
  notifications: (filtros) => req('GET', `/me/notifications${qs(filtros)}`),
  readNotification: (id) => req('POST', `/me/notifications/${id}/read`),
  readAllNotifications: () => req('POST', '/me/notifications/read-all'),
  savedSearch: (nombre, filtros) => req('POST', '/catalog/saved-searches', { body: { nombre, filtros } }),

  // purchase flow
  hold: (unidad_id, body) => req('POST', `/units/${unidad_id}/holds`, { body }),
  purchase2: (hold_id, descuento) => req('POST', '/purchases', { body: { hold_id, descuento } }),
  purchaseGet: (id) => req('GET', `/purchases/${id}`),
  kycRequest: (id) => req('POST', `/purchases/${id}/kyc`),
  kycState: (id) => req('GET', `/purchases/${id}/kyc`),
  // The buyer declares for this purchase: who they are and where the money will
  // come from. It can be corrected while the case is still open.
  kycDeclare: (id, body) => req('PUT', `/purchases/${id}/kyc/declaration`, { body }),
  kycDeclaration: (id) => req('GET', `/purchases/${id}/kyc/declaration`),
  // The decision is taken here, on the purchase itself: an approval applies at once, a rejection
  // waits for a second person that this same route confirms.
  kycDecide: (id, body) => req('POST', `/purchases/${id}/kyc/decision`, { body }),
  kycConfirm: (id, body) => req('POST', `/purchases/${id}/kyc/decision/confirm`, { body }),
  quote: (id, body) => req('POST', `/purchases/${id}/quote`, { body }),
  paymentOrder: (id, concepto) => req('POST', `/purchases/${id}/payment-order`, { body: { concepto } }),
  payment: (serialNo) => req('GET', `/payments/${serialNo}`),
  cancel: (id, motivo) => req('POST', `/purchases/${id}/cancel`, { body: { motivo } }),
  receipt: (id) => req('POST', `/purchases/${id}/receipt`),
  receiptGet: (id) => req('GET', `/purchases/${id}/receipt`),

  // The purchase in crypto. The developer opens it, hands the client the changer's payment link,
  // and the house that link belongs to accepts the conversion by hand.
  devPurchases: () => req('GET', '/me/developer/purchases'),
  devPurchaseOptions: () => req('GET', '/me/developer/purchases/options'),
  devPurchaseCreate: (body) => req('POST', '/me/developer/purchases', { body }),
  devPurchaseLink: (id, body) => req('POST', `/me/developer/purchases/${id}/link`, { body }),
  devPurchaseSend: (id) => req('POST', `/me/developer/purchases/${id}/send`),
  devPurchasePaid: (id, body) => req('POST', `/me/developer/purchases/${id}/paid`, { body }),
  devPurchaseForward: (id) => req('POST', `/me/developer/purchases/${id}/forward`),
  devPurchaseSettle: (id) => req('POST', `/me/developer/purchases/${id}/settle`),
  // The client's page, behind their own token: no session, the link is the permission.
  payView: (token) => req('GET', `/public/pay/${encodeURIComponent(token)}`, { auth: false }),
  // The exchange house's queue.
  changerQueue: () => req('GET', '/me/changer'),
  changerAccept: (id) => req('POST', `/me/changer/requests/${id}/accept`),
  changerConvert: (id, body) => req('POST', `/me/changer/requests/${id}/convert`, { body }),
  changerDecline: (id, motivo) => req('POST', `/me/changer/requests/${id}/decline`, { body: { motivo } }),
};
