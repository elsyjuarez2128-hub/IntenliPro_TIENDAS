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

#### Credenciales de la sandbox usada en las pruebas

Son credenciales **de pruebas** (no mueven dinero real). Si este repositorio se hace público, rota la app
de PayPal y la contraseña de la cuenta.

| Dato | Valor |
|---|---|
| Correo de la cuenta Personal (comprador) | `sb-gfihe54221733@personal.example.com` |
| Contraseña | `4S(/oAV/` |
| Client ID de la app sandbox | `BAAA4iGga9TaymWtvFuhD86cUHI6z55t_Ib4TvAmq_WtMLQQyOooe59A2Ao65rqZRxyF9jGw9fNe9QnqIA` |
| Secret de la app sandbox | `EB6GQzx7X3Qk89AMHnLF6naPlbrsjb9zmNJ8SBzf3T2Fqkh0lO_S4QnmqZotaV5-JCPGXeQu6IIBB7a3` |
| Moneda / entorno | `PAYPAL_ENV=sandbox`, `PAYPAL_CURRENCY=MXN`, `PAYPAL_MOCK=false` |
| Saldo de la cuenta | $842.56 MXN (USD $0.00, sin saldo en EUR) |

Dentro de la cuenta quedan estas formas de pago:

| Forma de pago | Uso |
|---|---|
| `Mastercard crédito ••2455` | Tarjeta normal para cobrar con éxito. |
| `Mastercard débito ••7122` | Tarjeta con trigger `CCREJECT-IF` (ver más abajo). |
| `ABC Capital ••0008` | Cuenta bancaria del sandbox; no admite MXN. |

Notas:

- El monto se calcula en el servidor y se verifica contra la captura de PayPal; el navegador no puede alterarlo.
- La orden pendiente se guarda en MongoDB (`OrdenPago`) y expira a las 2 horas si no se paga.
- Si el cobro se completa pero falla el guardado de la venta, se intenta un reembolso automático.
- No se usan webhooks: solo se aceptan capturas con estado `COMPLETED`.
- Si PayPal rechaza el cobro, la ventana de PayPal puede quedar abierta mostrando su propio error genérico
  (la abre un iframe de PayPal, así que la app no puede cerrarla). Para que el motivo real se lea sin
  problema, la app renombra la pestaña a **“⚠️ Pago rechazado”**, intenta traer la ventana al frente,
  hace scroll hasta la alerta y reactiva los botones de PayPal para reintentar. El carrito no se toca.

### 3. Cómo ocasionar un pago fallido (saldo insuficiente) en Sandbox

PayPal Sandbox permite forzar un rechazo real usando los *triggers* de tarjeta de la
[documentación oficial de pruebas](https://developer.paypal.com/sandbox-testing/card-testing).

#### La tarjeta de prueba usada

| Campo | Valor |
|---|---|
| Número | `5576444351227122` (Luhn válido, BIN `557644` de México) |
| Nombre | `CCREJECT-IF` ← **el trigger va aquí** |
| Apellido | `Doe` |
| Vencimiento | `12/31` |
| CVV | `123` |

#### Procedimiento

1. Deja el producto en el carrito (por ejemplo **Smartwatch deportivo**, $1,799.00 → total $2,086.84 con IVA)
   y ve a `/pago`.
2. Elige **PayPal**; se abre la ventana de PayPal Sandbox.
3. Inicia sesión con la cuenta Personal (correo y contraseña de la tabla anterior) si te lo pide.
4. En **Agregar tarjeta** pon los datos de la tabla anterior: **Nombre = `CCREJECT-IF`** (distingue
   mayúsculas), Apellido `Doe`, número `5576444351227122`, vencimiento `12/31`, CVV `123`.
5. **Guardar**: PayPal confirma *“¡Listo! La tarjeta está lista para usar”* y la deja como forma de pago.
6. **Pagar**: PayPal rechaza el cobro por fondos insuficientes y la app responde:

   ```
   PayPal rechazó el pago: no hay fondos suficientes o la tarjeta no fue autorizada.
   ```

7. Resultado esperado en la base de datos: **no se crea la venta, el stock no cambia** y la orden queda
   en estado `rechazada` (sin `ventaId`).

#### Reglas importantes descubiertas al probar

- El trigger **solo se puede activar desde el formulario “Agregar tarjeta” del checkout**, porque es el
  único que tiene campo **Nombre**. El formulario *Cartera → Asociar tarjeta* no lo tiene, así que por
  ahí la tarjeta se crea **sin trigger** (y sirve para cobrar con éxito, no para rechazarse).
- El trigger se guarda **en la tarjeta**, no en la orden: cualquier pago posterior con esa tarjeta se rechaza.
- **PayPal bloquea el número de tarjeta tras 2–3 rechazos** y lo muestra como *“No se puede utilizar
  Master_card ••XXXX para este pago”*. Borrar la tarjeta de la cartera no lo revive (el bloqueo es del
  número); hay que crear otra tarjeta con un número distinto.
- Números de repuesto del mismo BIN, Luhn-válidos, para cuando haga falta una tarjeta nueva con trigger:
  `5576444351227106`, `5576444351227130`, `5576444351227148`, `5576444351227155`.
- Con la misma tarjeta y un nombre normal (por ejemplo `John`) el pago **sí se cobra**: por eso la
  comparación control/rechazo con el mismo número demuestra que el rechazo lo provoca el trigger.

#### Qué hace el backend con el rechazo

El backend no da por buena la orden por el simple hecho de que PayPal la devuelva como `COMPLETED`:
también revisa el estado de la **captura** (`captures[0].status`). Si la captura no está `COMPLETED`:

- responde **HTTP 402** con `{ codigo: 'INSTRUMENT_DECLINED', responseCode, mensaje }`;
- la orden queda en estado `rechazada` (puede reintentarse con otra forma de pago);
- **no se crea la venta y no se descuenta el stock**.

`responseCode` es el código del procesador de PayPal (`processor_response.response_code`), por ejemplo
`5120` (saldo insuficiente), `5400` (tarjeta vencida) o `5180` (tarjeta no habilitada). El frontend
muestra el mensaje correspondiente y conserva el carrito intacto.

Otros triggers útiles: `CCAPPROVE-IF` (fuerza la aprobación), `CCREJECT-IF` (fuerza el rechazo),
`CCINSTRUMENT-IF` (fuerza un error de instrumentación).

### Estados de la orden de pago (`OrdenPago.estado`)

| Estado | Significado |
|---|---|
| `creada` | La orden existe en PayPal y está esperando el cobro. |
| `rechazada` | PayPal rechazó el cobro; no hay venta ni descuento de stock. Se puede reintentar con otra forma de pago. |
| `capturada` | El cobro se completó y la venta ya existe (incluye `ventaId`). |
| `fallida` | El cobro se completó pero la venta no pudo guardarse (se intenta el reembolso automático). |

## Flujo de pago

```
Carrito → POST /api/pagos/paypal/orden → PayPal / modo simulado
        → POST /api/pagos/paypal/capturar → venta + descuento de stock
        → /comprobante/:id
```

El descuento de stock y la creación de la venta se hacen en una transacción de MongoDB.
Si PayPal rechaza el cobro, la captura responde `402` y el flujo termina ahí: la orden queda
`rechazada`, sin venta y sin descuento de stock, y el usuario puede volver a intentar.

## Endpoints principales

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/salud` | público |
| POST | `/api/auth/registro`, `/api/auth/login` | público |
| GET | `/api/tiendas` | público |
| GET | `/api/productos`, `/api/productos/categorias` | público |
| POST | `/api/ventas` | JWT |
| GET | `/api/ventas/:id` | JWT (dueño o admin) |
| GET | `/api/estadisticas/:tiendaId?desde=&hasta=&metodoPago=&categoria=&agrupacion=` | JWT admin |
| GET | `/api/estadisticas/:tiendaId/export.csv` | JWT admin |
| GET | `/api/pagos/paypal/config` | público |
| POST | `/api/pagos/paypal/orden` | JWT |
| POST | `/api/pagos/paypal/capturar` | JWT |

`POST /api/pagos/paypal/capturar` responde `201` con la venta cuando el pago quedó `COMPLETED`, o `402` con
`{ codigo: 'INSTRUMENT_DECLINED', responseCode, mensaje }` cuando PayPal rechazó el cobro.

## Dashboard de ventas

El dashboard permite consultar cualquier rango de fechas, no solo 7/30/90 días:

- `desde` y `hasta` en formato `AAAA-MM-DD` (zona `America/Mexico_City`, `hasta` inclusive).
- `tiendaId=todas` para ver la cadena completa.
- `metodoPago=tarjeta|paypal`, `categoria=<nombre>` y `agrupacion=auto|dia|semana|mes`.
- `categoria` selecciona las ventas que incluyen esa categoría; los importes corresponden a la venta completa.
- `dias=7|30|90` se conserva por compatibilidad cuando no se envían fechas.
- `GET /api/estadisticas/:tiendaId/export.csv` descarga las ventas filtradas con BOM UTF-8 y separador `;`.

## Cuentas de ejemplo (`npm run seed`)

- Admin: `admin@tiendas.com` / `Admin123!`
- Cliente: `cliente@tiendas.com` / `Cliente123!`

Las credenciales de la cuenta **PayPal Sandbox** (comprador), la app sandbox, las tarjetas de prueba y el
procedimiento para Rechazar un pago están en
[PayPal Sandbox real](#2-paypal-sandbox-real) y
[Cómo ocasionar un pago fallido](#3-cómo-ocasionar-un-pago-fallido-saldo-insuficiente-en-sandbox).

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
