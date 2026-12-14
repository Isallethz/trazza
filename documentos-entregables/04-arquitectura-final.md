# Arquitectura Final — Trazza

## 1. Diagrama de Arquitectura (Original vs. Final)

![Diagrama de Arquitectura Original vs. Final de Trazza](arquitectura-diagrama.png)

> Archivo fuente vectorial: [arquitectura-diagrama.svg](arquitectura-diagrama.svg) | Versión en alta resolución: [arquitectura-diagrama.png](arquitectura-diagrama.png)

---

## 2. Comparativa: Arquitectura Original vs. Arquitectura Final

| Aspecto | Arquitectura Original (MVP Base) | Arquitectura Final (Producción) |
| :--- | :--- | :--- |
| **Presentación (`public/`)** | Catálogo básico, carrito, seguimiento y admin en una sola vista | **Home editorial**, Catálogo con filtros, Carrito, **Modal animado** (`TRZ-...` en 1 línea, copiar, ir a seguimiento), Vista Seguimiento y **Panel Admin separado** con login ligero |
| **Gestión Admin** | Tabla simple de productos y pedidos | **Inventario con miniaturas locales** + **Pedidos Recibidos** con filtro por persona, historial acumulado y estados con color |
| **Lógica de Negocio** | Endpoints base, stock y `TRZ-...` | Validación de stock y totales en servidor, código único `TRZ-YYYYMMDD-XXXX`, máquina de estados, reintegro de stock al cancelar y exclusión estricta de pagos/envíos |
| **Persistencia** | SQLite (`products`, `orders`, `order_items`) | SQLite (`better-sqlite3`) con snapshots históricos + assets locales en `public/` |
| **Gobernanza y QA** | Reglas iniciales | Flujo `[HUMANO]` + `[AGENTE:...]`, `CHANGELOG` / commits trazables, `AI Development Log` y **8/8 pruebas automatizadas** (Vitest + Supertest) |

---

## 3. Stack Tecnológico Real
- **Frontend:** HTML5, CSS3 editorial y JavaScript Vanilla servido estáticamente por Express (`public/`).
- **Backend / API:** Node.js v20 + Express (`src/app.js`, `src/server.js`, `src/services/orderService.js`).
- **Base de Datos:** SQLite con `better-sqlite3` (`src/db/database.js`, `src/db/seed.js`).
- **Pruebas:** Vitest + Supertest (`tests/orderService.unit.test.js`, `tests/api.test.js`).

---

## 4. Capas del Sistema Final
1. **Capa de Presentación (`public/`):**
   - **Cliente:** Home editorial, Catálogo con filtros (`search`, `category`, `inStock`), Carrito con validación `qty <= stock`, Modal animado de confirmación (`TRZ-...` en una línea, botón copiar e ir a seguimiento) y Seguimiento por código.
   - **Administrador:** Acceso separado con login ligero, **Inventario** con miniaturas locales y **Pedidos Recibidos** con filtro por persona, historial acumulado y badges de estado con color.
2. **Capa de Lógica de Negocio (`src/app.js`, `src/services/orderService.js`):**
   - Validación de stock y cálculo de totales en servidor.
   - Generación de código único `TRZ-YYYYMMDD-XXXX`.
   - Control de transiciones de estado (`PENDIENTE` → `CONFIRMADO` → `EN_PREPARACION` → `LISTO` → `ENTREGADO` o `CANCELADO`) y reintegro automático de stock al cancelar.
   - Exclusión estricta de pasarelas de pago y envíos externos.
3. **Capa de Persistencia (`SQLite / better-sqlite3` + Estáticos):**
   - `products`: `id`, `name`, `description`, `category`, `price`, `stock`, `isActive`, `createdAt`, `updatedAt`.
   - `orders`: `id`, `trackingCode` (único), `customerName`, `customerContact`, `notes`, `status`, `totalAmount`, `createdAt`, `updatedAt`.
   - `order_items`: `id`, `orderId`, `productId`, `productNameSnapshot`, `unitPriceSnapshot`, `quantity`, `subtotal`.
4. **Capa de Gobernanza, Cambios y Calidad:**
   - Flujo `[HUMANO]` + `[AGENTE:Arquitecto/Backend/Frontend/QA/Docs]`, `CHANGELOG` con commits trazables, `ai-development-log.md` y 8 pruebas automatizadas pasando al 100%.
