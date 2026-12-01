const moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
export const dinero = (n) => moneda.format(n || 0);
export const fechaHora = (f) => new Date(f).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

// Imagen de respaldo si la foto del producto no carga
export const IMG_RESPALDO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#E6EAF7"/><text x="50%" y="50%" fill="#5B6685" font-family="sans-serif" font-size="20" text-anchor="middle">Sin imagen</text></svg>'
  );

export const mensajeError = (e, defecto = 'Ocurrió un error, intenta de nuevo') =>
  e?.response?.data?.mensaje || defecto;
