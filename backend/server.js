require('dotenv').config();
const express = require('express');
const cors = require('cors');
const conectarDB = require('./src/config/db');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/salud', (req, res) => res.json({ ok: true, servicio: 'inteliPro_Tienda API' }));
app.use('/api/auth', require('./src/routes/authRoutes'));
app.use('/api/tiendas', require('./src/routes/tiendaRoutes'));
app.use('/api/productos', require('./src/routes/productoRoutes'));
app.use('/api/ventas', require('./src/routes/ventaRoutes'));
app.use('/api/estadisticas', require('./src/routes/estadisticasRoutes'));

// Manejo central de errores
app.use((err, req, res, next) => {
  console.error(err);
  if (err.name === 'CastError') return res.status(400).json({ mensaje: 'Identificador inválido' });
  res.status(500).json({ mensaje: 'Error interno del servidor' });
});

const PORT = process.env.PORT || 5000;
conectarDB().then(() => {
  app.listen(PORT, () => console.log(`API escuchando en http://localhost:${PORT}`));
});
