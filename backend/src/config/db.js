const mongoose = require('mongoose');

// Conexión a MongoDB Atlas mediante Mongoose usando la cadena SRV del archivo .env
module.exports = async function conectarDB() {
  const uri = process.env.MONGO_URI;
  if (!uri || uri.includes('USUARIO:PASSWORD')) {
    console.error('Falta configurar MONGO_URI: copia .env.example como .env y pega tu cadena real de Atlas.');
    process.exit(1);
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log(`Conectado a MongoDB Atlas -> base de datos: ${mongoose.connection.name}`);
  } catch (error) {
    console.error('Error al conectar con MongoDB Atlas:', error.message);
    if (/auth/i.test(error.message)) console.error('-> Usuario o contraseña incorrectos (si la contraseña tiene símbolos, codifícalos en la URI).');
    else console.error('-> Revisa que tu IP esté permitida en Atlas (Network Access) y que tengas internet.');
    process.exit(1);
  }
};