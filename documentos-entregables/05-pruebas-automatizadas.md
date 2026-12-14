# Evidencia de Pruebas Unitarias y Automatizadas — Trazza

Ejecutado con **Vitest + Supertest** (`npm test`):

- **`tests/orderService.unit.test.js` (3 pruebas):**
  - Generación de `trackingCode` único (`TRZ-YYYYMMDD-XXXX`).
  - Validación de carrito vacío / datos obligatorios.
  - Máquina de estados y preservación de snapshots históricos.
- **`tests/ratingAndMail.unit.test.js` (3 pruebas):**
  - Generación de `ratingToken` en `ENTREGADO` y límite de 1 calificación (`1–5 ★`) por pedido.
  - Fallback no bloqueante cuando faltan credenciales SMTP.
  - Destinatario real `to = customerContact` (nunca `MAIL_FROM`) en `PENDIENTE` (con ítems y notas), `LISTO` y `ENTREGADO`, y omisión segura si el contacto es solo teléfono.
- **`tests/api.test.js` (5 pruebas):**
  - Filtros de catálogo (`search`, `category`, `inStock`).
  - Creación de pedido en `PENDIENTE`, código único y descuento de stock.
  - Bloqueo de cantidades `< 1` o mayores al `stock`.
  - Transiciones de estado y reintegro de stock al cancelar.
  - Respuesta `404` para código inexistente.

**Resultado vigente:** `Test Files 3 passed (3)` | `Tests 11 passed (11)`.
