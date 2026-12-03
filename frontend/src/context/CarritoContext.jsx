import { createContext, useCallback, useContext, useEffect, useState } from 'react';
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
  // También actualiza precio y existencias para que la compra siempre use datos vigentes.
  const sincronizar = useCallback(async () => {
    try {
      const [respuestaTiendas, respuestaProductos] = await Promise.all([
        api.get('/tiendas'),
        api.get('/productos'),
      ]);
      const tiendas = respuestaTiendas.data || [];
      const productos = new Map((respuestaProductos.data || []).map((p) => [p._id, p]));

      setTiendaId((actual) =>
        tiendas.some((t) => t._id === actual) ? actual : tiendas[0]?._id || ''
      );

      setItems((previos) => {
        const vigentes = previos.flatMap((i) => {
          const producto = productos.get(i.producto?._id);
          if (!producto || producto.stock <= 0) return [];
          return [{ producto, cantidad: Math.min(i.cantidad, producto.stock) }];
        });
        const iguales =
          vigentes.length === previos.length &&
          vigentes.every(
            (i, n) =>
              i.producto._id === previos[n].producto?._id &&
              i.cantidad === previos[n].cantidad &&
              i.producto.stock === previos[n].producto?.stock &&
              i.producto.precio === previos[n].producto?.precio
          );
        return iguales ? previos : vigentes;
      });
    } catch {
      // Sin conexión se conserva el carrito local; el backend volverá a validar al pagar.
    }
  }, []);

  useEffect(() => {
    sincronizar();
  }, [sincronizar]);

  // Al volver a la pestaña se refrescan las existencias (por ejemplo, si se compró en otra ventana).
  useEffect(() => {
    const alVolver = () => {
      if (document.visibilityState === 'visible') sincronizar();
    };
    window.addEventListener('focus', alVolver);
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      window.removeEventListener('focus', alVolver);
      document.removeEventListener('visibilitychange', alVolver);
    };
  }, [sincronizar]);

  const agregar = (p) =>
    setItems((prev) => {
      const stock = Number(p.stock) || 0;
      if (stock <= 0) return prev;
      const existe = prev.find((i) => i.producto._id === p._id);
      if (existe)
        return prev.map((i) =>
          i.producto._id === p._id ? { ...i, cantidad: Math.min(i.cantidad + 1, stock) } : i
        );
      return [...prev, { producto: p, cantidad: 1 }];
    });

  const cambiarCantidad = (id, cantidad) =>
    setItems((prev) =>
      prev.map((i) =>
        i.producto._id === id
          ? { ...i, cantidad: Math.max(1, Math.min(cantidad, Number(i.producto.stock) || 0)) }
          : i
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
      value={{
        items,
        tiendaId,
        setTiendaId,
        agregar,
        cambiarCantidad,
        quitar,
        vaciar,
        sincronizar,
        subtotal,
        iva,
        total,
        cantidadTotal,
      }}
    >
      {children}
    </CarritoContext.Provider>
  );
}
