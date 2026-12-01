import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const CarritoContext = createContext(null);
export const useCarrito = () => useContext(CarritoContext);

const IVA = 0.16;

export function CarritoProvider({ children }) {
  // items = [{ producto, cantidad }]  -> la lista de productos de la compra (array)
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('carrito')) || [];
    } catch {
      return [];
    }
  });
  const [tiendaId, setTiendaId] = useState(() => localStorage.getItem('tiendaId') || '');

  useEffect(() => {
    localStorage.setItem('carrito', JSON.stringify(items));
  }, [items]);
  useEffect(() => {
    localStorage.setItem('tiendaId', tiendaId);
  }, [tiendaId]);

  // El carrito y la sucursal viven en localStorage, así que pueden quedar apuntando a datos
  // que ya no existen (por ejemplo si se recarga la base o se cambia de base de datos).
  // Al cargar la app se comparan con el catálogo actual y se descartan los que ya no existen.
  useEffect(() => {
    let activo = true;
    Promise.all([api.get('/tiendas'), api.get('/productos')])
      .then(([respuestaTiendas, respuestaProductos]) => {
        if (!activo) return;
        const tiendas = respuestaTiendas.data || [];
        const productos = new Map((respuestaProductos.data || []).map((p) => [p._id, p]));

        setTiendaId((actual) =>
          tiendas.some((t) => t._id === actual) ? actual : tiendas[0]?._id || ''
        );

        setItems((previos) => {
          const vigentes = previos.flatMap((i) => {
            const producto = productos.get(i.producto?._id);
            if (!producto || !producto.stock) return [];
            return [{ producto, cantidad: Math.min(i.cantidad, producto.stock) }];
          });
          const iguales =
            vigentes.length === previos.length &&
            vigentes.every((i, n) => i.producto === previos[n].producto && i.cantidad === previos[n].cantidad);
          return iguales ? previos : vigentes;
        });
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, []);

  const agregar = (p) =>
    setItems((prev) => {
      const existe = prev.find((i) => i.producto._id === p._id);
      if (existe)
        return prev.map((i) =>
          i.producto._id === p._id ? { ...i, cantidad: Math.min(i.cantidad + 1, p.stock) } : i
        );
      return [...prev, { producto: p, cantidad: 1 }];
    });

  const cambiarCantidad = (id, cantidad) =>
    setItems((prev) =>
      prev.map((i) =>
        i.producto._id === id ? { ...i, cantidad: Math.max(1, Math.min(cantidad, i.producto.stock)) } : i
      )
    );

  const quitar = (id) => setItems((prev) => prev.filter((i) => i.producto._id !== id));
  const vaciar = () => setItems([]);

  const subtotal = items.reduce((a, i) => a + i.producto.precio * i.cantidad, 0);
  const iva = subtotal * IVA;
  const total = subtotal + iva;
  const cantidadTotal = items.reduce((a, i) => a + i.cantidad, 0);

  return (
    <CarritoContext.Provider
      value={{ items, tiendaId, setTiendaId, agregar, cambiarCantidad, quitar, vaciar, subtotal, iva, total, cantidadTotal }}
    >
      {children}
    </CarritoContext.Provider>
  );
}
