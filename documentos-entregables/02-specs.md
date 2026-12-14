# Especificación y Guía Ejecutiva — Trazza (Catálogo y Gestión de Pedidos)

- **Curso:** Tópicos Especiales II — U.T.P. - F.I.S.C. @ 1GS-242 II 2026
- **Pregunta guía del proyecto:** ¿Cómo podemos utilizar IA con multiagentes para acelerar el ciclo completo de desarrollo de software sin sacrificar calidad?
- **Marca / Caso:** **Trazza** — Emprendimiento de cafetería y tazas artesanales (juego de palabras entre *tazas* y *trazabilidad*).
- **Director del Proyecto:** Humano (toma decisiones, dirige el flujo, aprueba cambios, realiza la demo y responde preguntas).
- **Fechas clave:**
  - **Presentación:** 14 de diciembre (6:30 PM – 8:30 PM, máx. 4 min, máx. 5 diapositivas: arquitectura original + final si hubo cambios, al menos 4 elementos de "Entregar" y AI Development Log, más DEMO en vivo y sesión de preguntas; asistencia obligatoria hasta que exponga el último).
  - **Entrega final en MS Teams:** 16 de diciembre hasta las 5:30 PM en la asignación "Proyecto Final" (incluyendo todos los elementos de la sección "Entregar" de la guía).

---

## 1. Outcome (Propósito y Alcance)

### Problema / Necesidad
Los pequeños emprendimientos como **Trazza** suelen gestionar pedidos de forma informal o dispersa, dificultando el control del inventario y la consulta rápida del estado de cada pedido sin depender de pasarelas de pago complejas ni integraciones logísticas externas.

### Objetivo
Aplicar IA generativa con un enfoque multiagente para construir una aplicación web de catálogo y gestión de pedidos para **Trazza**, cubriendo el ciclo completo de desarrollo y cumpliendo con los contenidos del semestre y todos los entregables requeridos.

### Alcance Incluido
- **Cliente:**
  - Explorar el catálogo de **Trazza** (café, bebidas/repostería de cafetería y tazas/productos).
  - Filtrar productos (por categoría, texto y disponibilidad).
  - Armar carrito, ajustar cantidades y eliminar ítems.
  - Registrar solicitud de compra (sin pasarela de pagos ni integración de envíos) y recibir un **código de seguimiento único** (ej. `TRZ-20261212-XXXX`).
  - Consultar estado y detalle del pedido usando su código de seguimiento.
- **Administrador:**
  - Crear, editar, activar/desactivar productos y gestionar inventario/stock.
  - Ver pedidos y actualizar el estado de cada pedido.

### Fuera de Alcance (Explícito)
- Pasarela de pagos en línea o cobros automatizados.
- Integración con empresas de mensajería/envíos, couriers o cálculo de tarifas externas.
- Facturación fiscal electrónica o módulos contables complejos.

---

## 2. Enfoque Agéntico, LLMs, MCP y Skills/Markdowns

- **Dirección:** El director humano lidera el proyecto; los agentes apoyan en distintas fases según se requiera.
- **Roles de agentes:**
  - `Arquitecto`: estructura del proyecto, modelo de datos, contratos de API y criterios de diseño técnico.
  - `Backend/DB`: persistencia, seed de **Trazza**, filtros, carrito, generación de `trackingCode` único, inventario y transiciones de estado.
  - `Frontend`: interfaz de cliente (catálogo, filtros, carrito, solicitud de pedido, seguimiento por código) y panel de administración.
  - `QA/Tests`: pruebas unitarias y pruebas automatizadas + validación de criterios de aceptación.
  - `Docs/Release`: `README.md`, historial de cambios, `AI Development Log`, gestión de Git (`branch`, `issues`, `commits`, `PRs`/equivalente, `push`) y checklist final.
- **LLMs y Esquema:** Se puede utilizar el modelo deseado (nube o local, o combinación de ambos) y cualquier lenguaje de programación.
- **MCP:** Si se integra con alguna tecnología relacionada con IA generativa o afines, utilizar MCP; si no hay integración de IA generativa en runtime dentro de la aplicación, documentar explícitamente que no aplica en esa capa.
- **Skills / Markdowns:** Incluir archivos de reglas/skills en Markdown dentro del repositorio para complementar la confección del proyecto.

---

## 3. Architecture y Modelo de Datos

- **Diagrama de arquitectura:** Pendiente de agregar por el director del proyecto (arquitectura de alto nivel original y final si hubo cambios).
- **Componentes base:**
  - **Frontend Web:** vistas de cliente (catálogo, filtros, carrito, checkout simple, seguimiento) y vista de administrador.
  - **Backend / API:** endpoints y lógica de negocio para catálogo, pedidos, seguimiento, inventario y estados.
  - **Base de Datos:** persistencia de productos, pedidos y detalle de pedidos.

### Modelo de Datos
- **Product (`Producto`):** `id`, `name`, `description`, `category`, `price`, `stock`, `isActive`, `createdAt`, `updatedAt`.
- **Order (`Pedido`):** `id`, `trackingCode` (único, ej. `TRZ-...`), `customerName`, `customerContact`, `notes`, `status` (`PENDIENTE` | `CONFIRMADO` | `EN_PREPARACION` | `LISTO` | `ENTREGADO` | `CANCELADO`), `totalAmount`, `createdAt`, `updatedAt`.
- **OrderItem (`DetallePedido`):** `id`, `orderId`, `productId`, `productNameSnapshot`, `unitPriceSnapshot`, `quantity`, `subtotal`.

---

## 4. Business Rules (Reglas de Negocio)

1. **Sin pago ni envío externo:** al registrar un pedido se crea una solicitud con estado inicial `PENDIENTE`, sin pasarela de pagos ni integración de envíos.
2. **Stock y totales:** al menos 1 ítem con `quantity >= 1`; no puede exceder el `stock` disponible del producto activo; el total se calcula en el servidor; se descuenta stock al registrar el pedido y se reintegra si el pedido pasa a `CANCELADO` (desde un estado previo no entregado).
3. **Código de seguimiento único:** cada pedido genera un `trackingCode` único para consultar su estado y detalle.
4. **Transición de estados:** `PENDIENTE` -> `CONFIRMADO` -> `EN_PREPARACION` -> `LISTO` -> `ENTREGADO`; `CANCELADO` permitido desde `PENDIENTE`, `CONFIRMADO` o `EN_PREPARACION` (no desde `ENTREGADO`).
5. **Integridad histórica:** editar o desactivar un producto no altera el historial de pedidos ya registrados.

---

## 5. API (Contratos Funcionales)

- `GET /api/products?search=&category=&inStock=` — Catálogo y filtros.
- `POST /api/orders` — Valida carrito y stock, calcula total, genera `trackingCode` único, descuenta stock y retorna `201 Created` con el pedido y su código de seguimiento.
- `GET /api/orders/track/:trackingCode` — Consulta estado, ítems y total por código de seguimiento.
- `GET /api/admin/products` — Lista productos (activos e inactivos).
- `POST /api/admin/products` — Crea producto.
- `PATCH /api/admin/products/:id` — Edita producto o ajusta stock.
- `GET /api/admin/orders?status=` — Lista pedidos.
- `PATCH /api/admin/orders/:id/status` — Actualiza estado del pedido validando transiciones.

---

## 6. Acceptance Criteria (Criterios de Aceptación)

- **CA-01:** Filtrar productos por categoría, texto o disponibilidad devuelve los resultados esperados.
- **CA-02:** El carrito calcula subtotales y total, y bloquea cantidades `< 1` o mayores al `stock`.
- **CA-03:** Enviar pedido crea registro en `PENDIENTE`, descuenta stock, devuelve `trackingCode` único y no invoca pasarela de pagos ni servicios de envío.
- **CA-04:** Consultar un `trackingCode` válido muestra estado, productos y total; un código inexistente muestra mensaje de no encontrado.
- **CA-05:** Crear producto o ajustar stock en admin se refleja en el catálogo y en la validación de compra.
- **CA-06:** Cambiar el estado de un pedido en admin persiste y se refleja al consultar el código de seguimiento.
- **CA-07:** El repositorio cuenta con uso de `branch`, `issues`, `commits` identificables (`[HUMANO]` / `[AGENTE:<rol>]`), `PRs`/equivalente, `push`, pruebas unitarias, pruebas automatizadas, historial de cambios, modelo de datos, `README.md`, `AI Development Log` y skills/markdowns (más diagrama de arquitectura cuando se incorpore).

---

## 7. Pasos de Ejecución (Ciclo Sugerido y Ahorro de Tokens)

Ejecutar en bloques cortos y limpios:

1. **Paso 1 — Setup, Git, Specs y Base:** elegir el stack más rápido, inicializar/crear repositorio Git, configurar remoto si está disponible, crear rama de trabajo, registrar issues base, crear skills/markdowns de apoyo y fijar `specs.md` y modelo de datos.
2. **Paso 2 — Backend y BD:** implementar esquema, seed de productos de **Trazza**, filtros, carrito/pedidos con `trackingCode` único, descuento/reintegro de stock, consulta por código y endpoints admin de inventario y estado de pedidos.
3. **Paso 3 — Frontend:** implementar vista de cliente (catálogo, filtros, carrito, solicitud de pedido, seguimiento por código) y vista de admin (inventario y cambio de estado).
4. **Paso 4 — Pruebas y Documentación:** crear pruebas unitarias y pruebas automatizadas, `README.md`, historial de cambios y completar el `AI Development Log`.
5. **Paso 5 — Cierre Git y Verificación:** documentar/abrir PRs o equivalente, realizar commits identificables (`[AGENTE:<rol>]` y `[HUMANO]`), ejecutar `git push` y verificar la lista de entregables para la presentación del 14 de diciembre y la entrega en MS Teams del 16 de diciembre a las 5:30 PM.

---

## 8. Git, Commits, Issues, PRs y Push

- **Ramas:** `main` y ramas de trabajo (ej. `feat/trazza-core`, `feat/tests-docs`).
- **Commits identificables:** prefijar cada commit según autoría y rol:
  - Agentes: `[AGENTE:Arquitecto]`, `[AGENTE:Backend]`, `[AGENTE:Frontend]`, `[AGENTE:QA]`, `[AGENTE:Docs]`
  - Humano: `[HUMANO]`
- **Issues y PRs / Equivalente:** crear issues y PRs en el remoto si es posible, o registrarlos en `docs/issues.md` y `docs/prs-changelog.md` junto con el historial de cambios.
- **Push:** subir los cambios al repositorio remoto sin incluir secretos ni `.env` con credenciales.

---

## 9. AI Log (Registro de Desarrollo Asistido por IA)

| Fecha/Hora | Rol / Agente | Modelo / Herramienta | Tarea / Prompt Resumen | Decisión / Resultado Clave | Autoría |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-12-12 | Director | — | Definición de Trazza, alcance sin pago/envío, dirección y revisión | Alcance cerrado y validación final | Humano |
| 2026-12-12 13:09 | Arquitecto | Antigravity (Gemini) | Setup Git, rama `feat/trazza-core`, skill de reglas, modelo de datos e issues | Base técnica y estructura definidas | Agente |
| 2026-12-12 13:10 | Backend/DB | Antigravity (Gemini) | Esquema SQLite, seed de 8 productos, API REST, stock y `trackingCode` | Endpoints y reglas transaccionales listas | Agente |
| 2026-12-12 13:12 | Frontend | Antigravity (Gemini) | Vistas de cliente (catálogo, filtros, carrito, seguimiento) y panel admin | Interfaz web funcional end-to-end | Agente |
| 2026-12-12 13:13 | QA/Tests | Antigravity (Gemini) | Pruebas unitarias (`orderService`) y de API (`supertest` + `vitest`) | 8/8 pruebas ejecutadas y aprobadas | Agente |
| 2026-12-12 13:13 | Docs/Release | Antigravity (Gemini) | `README.md`, `docs/prs-changelog.md`, `issues.md`, AI Log y commits | Repo documentado y listo para push | Agente |
| 2026-12-14 09:46 | Fullstack | Antigravity (Gemini) | SMTP Brevo (`.env` ignorado), calificación de pedidos (`1–5` ★) y métricas Admin | Notificaciones no bloqueantes en `PENDIENTE`/`LISTO`/`ENTREGADO` y rating único | Agente |
| 2026-12-14 10:45 | Frontend | Antigravity (Gemini) | Alertas de stock agotado/bajo y gráficas dinámicas en Dashboard Admin | Visualización por estado y categoría + `11/11` pruebas aprobadas | Agente |

---

## 10. Checklist de Entregables (Guía del Curso)

- [x] Repositorio Git con uso de `branch` (`main`, `feat/trazza-core`) — pendiente `push` al configurar remoto `origin`
- [x] `Issues` (`docs/issues.md`)
- [x] `Commits` identificables (`[AGENTE:Arquitecto]`, `[AGENTE:Backend]`, `[AGENTE:Frontend]`, `[AGENTE:QA]`, `[AGENTE:Docs]`)
- [x] `PRs` / Equivalente (`docs/prs-changelog.md`)
- [x] Pruebas unitarias (`tests/orderService.unit.test.js`)
- [x] Pruebas automatizadas (`tests/api.test.js`)
- [x] Historial de cambios (`docs/prs-changelog.md`)
- [x] Modelo de datos (`docs/data-model.md`)
- [ ] Diagrama de arquitectura (original y final si hubo cambios — pendiente por el director)
- [x] `README.md`
- [x] `AI Development Log` (`specs.md` sección 9)
- [x] `Specs` (`specs.md`)