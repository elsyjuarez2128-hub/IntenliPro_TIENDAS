const mongoose = require('mongoose');
const { randomUUID } = require('crypto');
const Tienda = require('../models/Tienda');
const OrdenPago = require('../models/OrdenPago');
const Venta = require('../models/Venta');
const { ErrorVenta, generarFolio, prepararDetalle, verificarStock, crearVenta } = require('../services/ventaService');
const paypal = require('../services/paypalService');

const TTL_MS = 2 * 60 * 60 * 1000;
const CORREO_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CORREOS_RECHAZADOS = new Set(['rechazado@demo.com', 'sinfondos@demo.com']);

const moneda = () => (process.env.PAYPAL_CURRENCY || 'MXN').toUpperCase();

// Motivos del procesador de PayPal cuando rechaza el cobro (processor_response.response_code).
const MOTIVOS_RECHAZO = {
  5120: 'Saldo insuficiente: PayPal rechazó el pago porque no hay fondos disponibles.',
  5400: 'La tarjeta con la que se intenta pagar está vencida.',
  '0500': 'El banco emisor rechazó el pago.',
  5100: 'El banco emisor rechazó el pago.',
  5180: 'La tarjeta no es válida o no está habilitada para esta compra.',
  1330: 'La tarjeta no es válida para esta compra.',
  9500: 'La tarjeta fue marcada como sospechosa de fraude.',
  9520: 'La tarjeta fue reportada como perdida o robada.',
  '00N7': 'El código de seguridad de la tarjeta no coincide.',
};

const motivoRechazo = (codigo) =>
  MOTIVOS_RECHAZO[String(codigo)] ||
  'PayPal rechazó el pago: no hay fondos suficientes o la tarjeta no fue autorizada.';

const ventaConDetalle = (id) =>
  Venta.findById(id)
    .populate('tiendaId', 'nombre ciudad direccion')
    .populate('usuarioId', 'nombre email');

// GET /api/pagos/paypal/config -> datos públicos que necesita el SDK del navegador
exports.config = (req, res) => {
  const modo = paypal.modoMock() ? 'mock' : 'paypal';
  res.json({
    modo,
    moneda: moneda(),
    clientId: modo === 'paypal' ? process.env.PAYPAL_CLIENT_ID : null,
  });
};

// POST /api/pagos/paypal/orden -> valida el carrito y crea la orden en PayPal (o simulada)
exports.crearOrden = async (req, res, next) => {
  try {
    const { tiendaId, items } = req.body;

    if (!tiendaId || !mongoose.isValidObjectId(tiendaId))
      throw new ErrorVenta('Selecciona una sucursal válida', 400);
    if (!(await Tienda.exists({ _id: tiendaId })))
      throw new ErrorVenta('La sucursal ya no existe. Recarga la página y vuelve a intentarlo.', 404);

    const { detalle, subtotal, iva, total } = await prepararDetalle(items);
    const folio = generarFolio();
    const usarMock = paypal.modoMock();

    const ordenId = usarMock
      ? `MOCK-${randomUUID().toUpperCase()}`
      : await paypal.crearOrden({ total, moneda: moneda(), folio, usuarioId: req.usuario.id });

    const orden = await OrdenPago.create({
      usuarioId: req.usuario.id,
      tiendaId,
      proveedor: usarMock ? 'mock' : 'paypal',
      items: detalle,
      folio,
      subtotal,
      iva,
      total,
      moneda: moneda(),
      paypalOrderId: ordenId,
      expiraEn: new Date(Date.now() + TTL_MS),
    });

    res.status(201).json({
      ordenId,
      total,
      moneda: orden.moneda,
      modo: orden.proveedor === 'mock' ? 'mock' : 'paypal',
      expiraEn: orden.expiraEn,
    });
  } catch (e) {
    next(e);
  }
};

// POST /api/pagos/paypal/capturar -> cobra en PayPal y crea la venta
exports.capturar = async (req, res, next) => {
  try {
    const { ordenId, correo } = req.body;
    if (!ordenId || typeof ordenId !== 'string')
      throw new ErrorVenta('La orden de PayPal es inválida', 400);

    const orden = await OrdenPago.findOne({ paypalOrderId: ordenId });
    if (!orden) throw new ErrorVenta('La orden de pago no existe o expiró', 404);
    if (String(orden.usuarioId) !== req.usuario.id)
      throw new ErrorVenta('No tienes permisos sobre esta orden', 403);

    // Si el navegador reintenta, devolvemos la venta ya creada en lugar de cobrar dos veces.
    if (orden.estado === 'capturada' && orden.ventaId) {
      return res.json(await ventaConDetalle(orden.ventaId));
    }
    // Una orden rechazada por PayPal puede volver a cobrarse con otra forma de pago.
    if (!['creada', 'rechazada'].includes(orden.estado))
      throw new ErrorVenta('Esta orden ya no se puede cobrar', 409);
    if (orden.expiraEn && orden.expiraEn < new Date())
      throw new ErrorVenta('La orden de pago expiró, vuelve a intentarlo', 410);

    let capturaId;
    let correoPago = correo;
    let estado = 'Aprobado';

    if (orden.proveedor === 'mock') {
      const email = String(correo || '').trim().toLowerCase();
      if (!CORREO_RE.test(email)) throw new ErrorVenta('Escribe un correo de PayPal válido', 400);
      if (CORREOS_RECHAZADOS.has(email)) {
        return res.status(402).json({
          mensaje: 'PayPal rechazó el pago (simulación). Prueba con otro correo.',
          codigo: 'INSTRUMENT_DECLINED',
        });
      }
      capturaId = `MOCK-CAP-${randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase()}`;
      correoPago = email;
    } else {
      let data;
      try {
        data = await paypal.capturarOrden(ordenId);
      } catch (e) {
        // Dos pestañas intentaron cobrar la misma orden: devolvemos la venta que ya existe.
        if (e.issue === 'ORDER_ALREADY_CAPTURED') {
          const actual = await OrdenPago.findOne({ paypalOrderId: ordenId });
          if (actual?.ventaId) return res.json(await ventaConDetalle(actual.ventaId));
        }
        // PayPal rechazó el cobro: la orden queda disponible para reintentar con otra forma de pago.
        if (e.issue === 'INSTRUMENT_DECLINED') {
          orden.estado = 'rechazada';
          await orden.save();
          return res.status(402).json({
            mensaje: motivoRechazo(e.responseCode),
            codigo: 'INSTRUMENT_DECLINED',
            responseCode: e.responseCode || null,
          });
        }
        throw e;
      }

      const captura = data.purchase_units?.[0]?.payments?.captures?.[0];
      if (!captura) throw new ErrorVenta('PayPal no devolvió los datos de la captura', 502);

      // PayPal puede devolver la orden como COMPLETED y aun así rechazar el cobro
      // (por ejemplo, saldo insuficiente: processor_response.response_code = 5120).
      // Si no revisamos el estado de la captura, se crearía la venta y se descontaría el stock
      // sin que se haya cobrado nada.
      if (String(captura.status || '').toUpperCase() !== 'COMPLETED') {
        const codigoProcesador = captura.processor_response?.response_code || null;
        orden.estado = 'rechazada';
        await orden.save();
        return res.status(402).json({
          mensaje: motivoRechazo(codigoProcesador),
          codigo: 'INSTRUMENT_DECLINED',
          responseCode: codigoProcesador,
        });
      }

      if (data?.status !== 'COMPLETED') {
        return res.status(409).json({
          mensaje: `El pago quedó en estado ${data?.status || 'desconocido'}. Intenta de nuevo.`,
          codigo: data?.status,
        });
      }

      const monto = Number(captura.amount?.value);
      const monedaCapturada = String(captura.amount?.currency_code || '').toUpperCase();

      // Nunca se crea una venta cuyo cobro real no coincida con lo que se guardó al crear la orden.
      if (monedaCapturada !== orden.moneda || Math.abs(monto - orden.total) > 0.009) {
        try {
          await paypal.reembolsar(captura.id, { total: monto, moneda: monedaCapturada });
        } catch (e) {
          console.error('No se pudo reembolsar el cobro con monto distinto:', e.message);
        }
        orden.estado = 'fallida';
        await orden.save();
        throw new ErrorVenta('El monto cobrado por PayPal no coincide con la orden', 409);
      }

      capturaId = captura.id;
      correoPago = data.payer?.email_address || data.payment_source?.paypal?.email_address || 'cuenta PayPal';
      estado = 'Aprobado';
    }

    let venta;
    try {
      await verificarStock(orden.items);

      venta = await crearVenta({
        usuarioId: req.usuario.id,
        tiendaId: orden.tiendaId,
        detalle: orden.items,
        subtotal: orden.subtotal,
        iva: orden.iva,
        total: orden.total,
        folio: orden.folio,
        pago: {
          metodo: 'paypal',
          correo: correoPago,
          referencia: ordenId,
          capturaId,
          estado,
        },
      });
    } catch (e) {
      // Otra petición simultánea ya creó la venta de esta misma orden.
      if (e.code === 11000) {
        const actual = await OrdenPago.findOne({ paypalOrderId: ordenId });
        if (actual?.ventaId) return res.json(await ventaConDetalle(actual.ventaId));
      }

      if (orden.proveedor === 'paypal') {
        try {
          await paypal.reembolsar(capturaId, { total: orden.total, moneda: orden.moneda });
        } catch (reembolsoError) {
          console.error('Cobro sin venta y sin reembolso automático:', reembolsoError.message);
        }
      }
      orden.estado = 'fallida';
      await orden.save();
      throw e;
    }

    orden.estado = 'capturada';
    orden.capturaId = capturaId;
    orden.correo = correoPago;
    orden.ventaId = venta._id;
    orden.expiraEn = null; // conservar el registro para auditoría
    await orden.save();

    res.status(201).json(venta);
  } catch (e) {
    next(e);
  }
};
