const mongoose = require('mongoose');
const Venta = require('../models/Venta');

// Genera toda la información estadística de UNA tienda con un solo pipeline de agregación ($facet)
exports.obtenerEstadisticas = async (tiendaId, dias = 30) => {
  const desde = new Date();
  desde.setDate(desde.getDate() - dias);
  desde.setHours(0, 0, 0, 0);

  const [r] = await Venta.aggregate([
    { $match: { tiendaId: new mongoose.Types.ObjectId(tiendaId), fecha: { $gte: desde } } },
    {
      $facet: {
        resumen: [
          { $group: { _id: null, ingresos: { $sum: '$total' }, ventas: { $sum: 1 }, ticketPromedio: { $avg: '$total' } } },
        ],
        unidades: [{ $unwind: '$productos' }, { $group: { _id: null, total: { $sum: '$productos.cantidad' } } }],
        ventasPorDia: [
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$fecha', timezone: 'America/Mexico_City' } },
              ingresos: { $sum: '$total' },
              ventas: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ],
        topProductos: [
          { $unwind: '$productos' },
          {
            $group: {
              _id: '$productos.nombre',
              unidades: { $sum: '$productos.cantidad' },
              ingresos: { $sum: '$productos.subtotal' },
            },
          },
          { $sort: { unidades: -1 } },
          { $limit: 5 },
        ],
        porCategoria: [
          { $unwind: '$productos' },
          { $group: { _id: '$productos.categoria', ingresos: { $sum: '$productos.subtotal' } } },
          { $sort: { ingresos: -1 } },
        ],
        ultimasVentas: [{ $sort: { fecha: -1 } }, { $limit: 6 }, { $project: { folio: 1, fecha: 1, total: 1 } }],
      },
    },
  ]);

  const resumen = r.resumen[0] || { ingresos: 0, ventas: 0, ticketPromedio: 0 };
  return {
    tiendaId,
    dias,
    resumen: {
      ingresos: resumen.ingresos,
      ventas: resumen.ventas,
      ticketPromedio: resumen.ticketPromedio,
      unidades: r.unidades[0]?.total || 0,
    },
    ventasPorDia: r.ventasPorDia.map((d) => ({ fecha: d._id, ingresos: d.ingresos, ventas: d.ventas })),
    topProductos: r.topProductos.map((p) => ({ nombre: p._id, unidades: p.unidades, ingresos: p.ingresos })),
    porCategoria: r.porCategoria.map((c) => ({ categoria: c._id, ingresos: c.ingresos })),
    ultimasVentas: r.ultimasVentas,
  };
};
