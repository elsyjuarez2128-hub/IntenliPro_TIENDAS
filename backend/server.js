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
app.use('/api/pagos', require('./src/routes/pagoRoutes'));

// Manejo central de errores
app.use((err, req, res, next) => {
  console.error(err);

  if (err.name === 'CastError') return res.status(400).json({ mensaje: 'Identificador inválido' });
  if (err.name === 'ValidationError')
    return res.status(400).json({ mensaje: 'Revisa los datos enviados' });
  if (err.code === 11000)
    return res.status(409).json({ mensaje: 'Ya existe un registro con esos datos' });
  if (err.name === 'ErrorVenta')
    return res.status(err.status || 400).json({ mensaje: err.message });
  if (err.name === 'PayPalError')
    return res.status(err.status || 502).json({
      mensaje: err.message,
      codigo: err.issue,
      responseCode: err.responseCode || null,
      debugId: err.debugId,
    });

  res.status(500).json({ mensaje: 'Error interno del servidor' });
});

const PORT = process.env.PORT || 5000;
conectarDB().then(() => {
  app.listen(PORT, () => console.log(`API escuchando en http://localhost:${PORT}`));
});
