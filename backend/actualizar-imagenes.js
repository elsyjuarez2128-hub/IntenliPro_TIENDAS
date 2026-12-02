require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Producto = require('./src/models/Producto');

const carpeta = path.join(__dirname, '..', 'frontend', 'public', 'img');

const archivos = {
  'Audífonos inalámbricos': 'audifonosinalambricos.jpg',
  'Teclado mecánico': 'tecladomecanico.jpg',
  'Smartwatch deportivo': 'smartwatchdeportivo.jpg',
  'Bocina Bluetooth': 'bocinabluetho.jpg',
  'Licuadora 15 velocidades': 'licuadora.jpg',
  'Lámpara de escritorio LED': 'lamparaescritorio.jpg',
  'Set de sartenes antiadherentes': 'setsartenes.jpg',
  'Cafetera de goteo': 'cafetera.jpg',
  'Café molido 500 g': 'cafemolido.jpg',
  'Aceite de oliva 500 ml': 'aceiteoliva.png',
  'Pasta integral (paquete de 6)': 'pastaintegral.jpg',
  'Miel de abeja 350 g': 'mieldeabeja.jpg',
  'Tapete de yoga': 'tapetedeypoga.jpg',
  'Pesas ajustables (2 piezas)': 'pesasajustables.jpg',
  'Botella térmica 1 L': 'termno.jpg',
  'Mochila deportiva': 'mochiladeportiva.jpg',
};

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  for (const [nombre, archivo] of Object.entries(archivos)) {
    if (!fs.existsSync(path.join(carpeta, archivo))) {
      console.log(`Sin archivo para: ${nombre} (${archivo})`);
      continue;
    }
    await Producto.updateOne({ nombre }, { imagen: `/img/${archivo}` });
    console.log(`OK  ${nombre} -> /img/${archivo}`);
  }
  await mongoose.disconnect();
})();