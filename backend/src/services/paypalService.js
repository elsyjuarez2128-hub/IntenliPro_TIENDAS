// Cliente mínimo de la API REST de PayPal (Orders v2). No requiere SDK: usa fetch nativo.
const BASE =
  process.env.PAYPAL_ENV === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';

const TIMEOUT_MS = 15000;

class PayPalError extends Error {
  constructor(mensaje, { status = 502, issue, debugId, responseCode } = {}) {
    super(mensaje);
    this.name = 'PayPalError';
    this.status = status;
    this.issue = issue;
    this.debugId = debugId;
    this.responseCode = responseCode;
  }
}

const credenciales = () => ({
  id: process.env.PAYPAL_CLIENT_ID || '',
  secret: process.env.PAYPAL_CLIENT_SECRET || '',
});

const configurado = () => Boolean(credenciales().id && credenciales().secret);

let avisoMock = false;
function modoMock() {
  if (process.env.PAYPAL_MOCK === 'true') return true;
  if (!configurado()) {
    if (!avisoMock) {
      console.warn('PayPal sin credenciales: se usará el modo simulado (PAYPAL_MOCK).');
      avisoMock = true;
    }
    return true;
  }
  return false;
}

// Caché en memoria del token de aplicación (evita pedir uno nuevo en cada pago).
const cacheToken = { token: null, expira: 0 };

async function obtenerToken() {
  if (cacheToken.token && Date.now() < cacheToken.expira) return cacheToken.token;

  const { id, secret } = credenciales();
  if (!id || !secret) throw new PayPalError('PayPal no está configurado', { status: 503, issue: 'NOT_CONFIGURED' });

  const auth = Buffer.from(`${id}:${secret}`).toString('base64');
  let respuesta;
  try {
    respuesta = await fetch(`${BASE}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    throw new PayPalError('No se pudo contactar a PayPal', { status: 503, issue: 'NETWORK' });
  }

  const data = await respuesta.json().catch(() => null);
  if (!respuesta.ok || !data?.access_token) {
    throw new PayPalError('PayPal rechazó las credenciales de la aplicación', {
      status: 503,
      issue: 'AUTH',
      debugId: data?.debug_id,
    });
  }

  cacheToken.token = data.access_token;
  cacheToken.expira = Date.now() + Math.max(60, Number(data.expires_in || 0) - 60) * 1000;
  return cacheToken.token;
}

// PayPal puede rechazar el cobro aunque la orden quede en estado COMPLETED.
// Cuando pasa, el motivo real viene en processor_response.response_code
// (5120 = fondos insuficientes, 5400 = tarjeta vencida, 0500 = banco no autoriza, etc.).
function codigoProcesador(data) {
  const capturas = data?.purchase_units?.flatMap((u) => u?.payments?.captures || []) || [];
  const codigo = capturas.find((c) => c?.processor_response?.response_code)?.processor_response?.response_code;
  return codigo || null;
}

async function llamar(ruta, { method = 'GET', body, headers = {} } = {}) {
  const token = await obtenerToken();

  let respuesta;
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    throw new PayPalError('No se pudo contactar a PayPal', { status: 503, issue: 'NETWORK' });
  }

  const data = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    if (respuesta.status === 401) {
      cacheToken.token = null;
      cacheToken.expira = 0;
    }
    const detalle = data?.details?.[0];
    const issue = detalle?.issue;
    const mensaje = detalle?.description || data?.message || 'PayPal rechazó la operación';
    const status = issue === 'INSTRUMENT_DECLINED' ? 402 : respuesta.status === 422 ? 422 : 502;
    const responseCode = codigoProcesador(data);
    throw new PayPalError(mensaje, { status, issue, debugId: data?.debug_id, responseCode });
  }

  return data;
}

async function crearOrden({ total, moneda, folio, usuarioId }) {
  const data = await llamar('/v2/checkout/orders', {
    method: 'POST',
    headers: { 'PayPal-Request-Id': `orden-${folio}` },
    body: {
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: 'default',
          invoice_id: folio,
          custom_id: String(usuarioId),
          description: 'Compra en InteliPro Tienda',
          amount: { currency_code: moneda, value: total.toFixed(2) },
        },
      ],
    },
  });

  if (!data?.id) throw new PayPalError('PayPal no devolvió el identificador de la orden');
  return data.id;
}

async function capturarOrden(orderId) {
  return llamar(`/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
    method: 'POST',
    headers: { 'PayPal-Request-Id': `captura-${orderId}` },
    body: {},
  });
}

// Solo se usa para devolver el dinero si el cobro se hizo pero la venta no pudo guardarse.
async function reembolsar(capturaId, { total, moneda }) {
  return llamar(`/v2/payments/captures/${encodeURIComponent(capturaId)}/refund`, {
    method: 'POST',
    headers: { 'PayPal-Request-Id': `reembolso-${capturaId}` },
    body: { amount: { value: Number(total).toFixed(2), currency_code: moneda } },
  });
}

module.exports = { PayPalError, configurado, modoMock, crearOrden, capturarOrden, reembolsar, codigoProcesador };
