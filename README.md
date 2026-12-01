# InteliPro Tienda

Sistema de gestión de una cadena de tiendas: catálogo, carrito, pago con tarjeta (simulado), pago con **PayPal
Sandbox**, comprobante imprimible y dashboard de ventas por sucursal.

## Tecnologías

- **Backend:** Node.js 18+, Express 4, Mongoose 8, MongoDB Atlas, JWT.
- **Frontend:** React 18, Vite 5, React Router 6, Axios, Recharts y `@paypal/react-paypal-js`.

## Instalación

```bash
# Backend
cd backend
npm install
cp .env.example .env    # completa MONGO_URI, JWT_SECRET y PayPal
npm run seed            # OJO: borra tiendas, productos y ventas (pide --force si ya hay datos)
npm run dev             # http://localhost:5000

# Frontend (otra terminal)
cd frontend
npm install
npm run dev             # http://localhost:5173
```

El frontend usa el proxy de Vite (`/api` → `http://localhost:5000`), por lo que no necesita variables propias.

## Variables del backend

```env
PORT=5000
CLIENT_URL=http://localhost:5173
JWT_SECRET=una_clave_larga_y_secreta
MONGO_URI=mongodb+srv://usuario:password@cluster/db

# PayPal
PAYPAL_MOCK=true            # true = simulación local sin internet
PAYPAL_ENV=sandbox          # sandbox | live
PAYPAL_CURRENCY=MXN
PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
```

`PAYPAL_CLIENT_SECRET` nunca se envía al navegador. Si `PAYPAL_MOCK=true`, o si faltan las credenciales, la app
usa el modo simulado automáticamente.

## Modos de pago con PayPal

### 1. Modo simulado (por defecto)

No requiere cuenta de PayPal ni internet. En `/pago` elige **PayPal**, escribe un correo de prueba y aprueba el
pago simulado.

- `comprador@demo.com` → pago aprobado.
- `rechazado@demo.com` o `sinfondos@demo.com` → pago rechazado (la venta no se crea y el stock no cambia).

### 2. PayPal Sandbox real

1. Entra a [developer.paypal.com](https://developer.paypal.com) y crea una app en **Sandbox**.
2. Copia **Client ID** y **Secret** en `backend/.env`.
3. En **Sandbox → Accounts**, usa o crea una cuenta **Business** (México, MXN) y una **Personal** (comprador).
4. Cambia `PAYPAL_MOCK=false` y reinicia el backend.
5. En `/pago` elige PayPal, inicia sesión en la ventana de sandbox con la cuenta Personal y aprueba.

Notas:

- El monto se calcula en el servidor y se verifica contra la captura de PayPal; el navegador no puede alterarlo.
- La orden pendiente se guarda en MongoDB (`OrdenPago`) y expira a las 2 horas si no se paga.
- Si el cobro se completa pero falla el guardado de la venta, se intenta un reembolso automático.
- No se usan webhooks: solo se aceptan capturas con estado `COMPLETED`.

## Flujo de pago

```
Carrito → POST /api/pagos/paypal/orden → PayPal / modo simulado
        → POST /api/pagos/paypal/capturar → venta + descuento de stock
        → /comprobante/:id
```

El descuento de stock y la creación de la venta se hacen en una transacción de MongoDB.

## Endpoints principales

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/salud` | público |
| POST | `/api/auth/registro`, `/api/auth/login` | público |
| GET | `/api/tiendas` | público |
| GET | `/api/productos`, `/api/productos/categorias` | público |
| POST | `/api/ventas` | JWT |
| GET | `/api/ventas/:id` | JWT (dueño o admin) |
| GET | `/api/estadisticas/:tiendaId?dias=7|30|90` | JWT admin |
| GET | `/api/pagos/paypal/config` | público |
| POST | `/api/pagos/paypal/orden` | JWT |
| POST | `/api/pagos/paypal/capturar` | JWT |

## Cuentas de ejemplo (`npm run seed`)

- Admin: `admin@tiendas.com` / `Admin123!`
- Cliente: `cliente@tiendas.com` / `Cliente123!`

## Estructura

```
backend/
  src/models/        Usuario, Tienda, Producto, Venta, OrdenPago
  src/services/      ventaService (carrito/stock), paypalService, estadisticasService
  src/controllers/   auth, productos, tiendas, ventas, pagos, estadísticas
  src/routes/        rutas de la API
frontend/
  src/pages/         Catalogo, Carrito, Pago, Comprobante, Login, Dashboard
  src/components/    SelectorMetodoPago, PayPalCheckout, Navbar, gráficas
  src/context/       AuthContext, CarritoContext
```
