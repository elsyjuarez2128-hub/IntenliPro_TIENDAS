require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Producto = require('./src/models/Producto');

const carpeta = path.join(__dirname, '..', 'frontend', 'public', 'img');
const extensiones = ['jpg', 'jpeg', 'png', 'webp', 'avif', 'svg']; // las fotos tienen prioridad sobre el svg

const archivos = {
  'Audífonos inalámbricos': 'headphones',
  'Teclado mecánico': 'keyboard',
  'Smartwatch deportivo': 'smartwatch',
  'Bocina Bluetooth': 'speaker',
  'Licuadora 15 velocidades': 'blender',
  'Lámpara de escritorio LED': 'desklamp',
  'Set de sartenes antiadherentes': 'frying-pan',
  'Cafetera de goteo': 'coffeemaker',
  'Café molido 500 g': 'coffee-beans',
  'Aceite de oliva 500 ml': 'olive-oil',
  'Pasta integral (paquete de 6)': 'pasta',
  'Miel de abeja 350 g': 'honey',
  'Tapete de yoga': 'yoga-mat',
  'Pesas ajustables (2 piezas)': 'dumbbell',
  'Botella térmica 1 L': 'water-bottle',
  'Mochila deportiva': 'backpack',
};

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  for (const [nombre, slug] of Object.entries(archivos)) {
    const ext = extensiones.find((e) => fs.existsSync(path.join(carpeta, `${slug}.${e}`)));
    if (!ext) { console.log(`Sin archivo para: ${nombre} (${slug})`); continue; }
    await Producto.updateOne({ nombre }, { imagen: `/img/${slug}.${ext}` });
    console.log(`OK  ${nombre} -> /img/${slug}.${ext}`);
  }
  await mongoose.disconnect();
})();
