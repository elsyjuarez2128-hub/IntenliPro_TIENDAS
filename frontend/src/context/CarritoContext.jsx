import { createContext, useContext, useEffect, useState } from 'react';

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
