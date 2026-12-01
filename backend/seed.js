// Carga datos de ejemplo en MongoDB Atlas: node seed.js  (o: npm run seed)
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Usuario = require('./src/models/Usuario');
const Tienda = require('./src/models/Tienda');
const Producto = require('./src/models/Producto');
const Venta = require('./src/models/Venta');
const img = (slug) => `/img/${slug.replace(',', '-')}.svg`;

const catalogo = [
  ['Audífonos inalámbricos', 'Tecnología', 899, 'headphones', 'Cancelación de ruido y 30 horas de batería.'],
  ['Teclado mecánico', 'Tecnología', 1249, 'keyboard', 'Switches rojos con iluminación blanca.'],
  ['Smartwatch deportivo', 'Tecnología', 1799, 'smartwatch', 'GPS integrado y monitor de ritmo cardiaco.'],
  ['Bocina Bluetooth', 'Tecnología', 649, 'speaker', 'Resistente al agua, 12 horas de uso.'],
  ['Licuadora 15 velocidades', 'Hogar', 1099, 'blender', 'Vaso de vidrio de 1.5 litros.'],
  ['Lámpara de escritorio LED', 'Hogar', 349, 'desklamp', 'Brazo flexible y tres niveles de brillo.'],
  ['Set de sartenes antiadherentes', 'Hogar', 1399, 'frying,pan', 'Tres piezas aptas para inducción.'],
  ['Cafetera de goteo', 'Hogar', 799, 'coffeemaker', 'Jarra de 12 tazas con apagado automático.'],
  ['Café molido 500 g', 'Despensa', 189, 'coffee,beans', 'Tostado medio, grano de altura.'],
  ['Aceite de oliva 500 ml', 'Despensa', 159, 'olive,oil', 'Extra virgen, primera extracción en frío.'],
  ['Pasta integral (paquete de 6)', 'Despensa', 99, 'pasta', 'Alta en fibra, cocción en 9 minutos.'],
  ['Miel de abeja 350 g', 'Despensa', 125, 'honey', 'Miel pura, sin conservadores.'],
  ['Tapete de yoga', 'Deportes', 329, 'yoga,mat', 'Antiderrapante de 6 mm.'],
  ['Pesas ajustables (2 piezas)', 'Deportes', 1199, 'dumbbell', 'De 2 a 12 kg cada una.'],
  ['Botella térmica 1 L', 'Deportes', 279, 'water,bottle', 'Acero inoxidable, mantiene el frío 24 horas.'],
  ['Mochila deportiva', 'Deportes', 649, 'backpack', 'Compartimento para laptop de 15 pulgadas.'],
];

const aleatorio = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const redondear = (n) => Math.round(n * 100) / 100;

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Conectado a Atlas:', mongoose.connection.name);

  await Promise.all([Usuario.deleteMany(), Tienda.deleteMany(), Producto.deleteMany(), Venta.deleteMany()]);

  const [admin, cliente] = await Usuario.insertMany([
    { nombre: 'Administrador', email: 'admin@tiendas.com', password: await bcrypt.hash('Admin123!', 10), rol: 'admin' },
    { nombre: 'Cliente Demo', email: 'cliente@tiendas.com', password: await bcrypt.hash('Cliente123!', 10), rol: 'cliente' },
  ]);

  const tiendas = await Tienda.insertMany([
    { nombre: 'Sucursal Centro', ciudad: 'León', direccion: 'Av. Principal 120' },
    { nombre: 'Sucursal Norte', ciudad: 'Querétaro', direccion: 'Blvd. del Parque 450' },
    { nombre: 'Sucursal Plaza Sur', ciudad: 'Irapuato', direccion: 'Calle Hidalgo 88' },
  ]);

  const productos = await Producto.insertMany(
    catalogo.map(([nombre, categoria, precio, palabra, descripcion], i) => ({
      nombre, categoria, precio, descripcion, imagen: img(palabra, i + 1), stock: 500,
    }))
  );

  // 180 ventas repartidas en los últimos 90 días para que el dashboard tenga información
  const ventas = [];
  for (let n = 1; n <= 180; n++) {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() - aleatorio(0, 89));
    fecha.setHours(aleatorio(9, 20), aleatorio(0, 59), 0, 0);

    const elegidos = [...productos].sort(() => Math.random() - 0.5).slice(0, aleatorio(1, 4));
    const detalle = elegidos.map((p) => {
      const cantidad = aleatorio(1, 3);
      return { productoId: p._id, nombre: p.nombre, categoria: p.categoria, precio: p.precio, cantidad, subtotal: redondear(p.precio * cantidad) };
    });
    const subtotal = redondear(detalle.reduce((a, d) => a + d.subtotal, 0));
    const iva = redondear(subtotal * 0.16);
    ventas.push({
      folio: `VTA-SEED-${String(n).padStart(4, '0')}`,
      usuarioId: cliente._id,
      tiendaId: tiendas[aleatorio(0, tiendas.length - 1)]._id,
      fecha,
      productos: detalle,
      subtotal, iva, total: redondear(subtotal + iva),
      pago: { titular: 'Cliente Demo', ultimos4: String(aleatorio(1000, 9999)), estado: 'Aprobado' },
    });
  }
  await Venta.insertMany(ventas);

  console.log(`Listo: ${tiendas.length} tiendas, ${productos.length} productos, ${ventas.length} ventas, 2 usuarios`);
  console.log('Admin   -> admin@tiendas.com / Admin123!');
  console.log('Cliente -> cliente@tiendas.com / Cliente123!');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
