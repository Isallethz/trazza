# PRs e Historial de Cambios — Trazza

## Pull Requests (Equivalente Local)
| PR | Rama Origen | Rama Destino | Descripción | Autoría | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| PR #1 | `feat/trazza-core` | `main` | Setup inicial, modelo de datos, backend SQLite/Express, seed de Trazza, frontend cliente/admin, pruebas unitarias/API y documentación | `[AGENTE:Arquitecto]`, `[AGENTE:Backend]`, `[AGENTE:Frontend]`, `[AGENTE:QA]`, `[AGENTE:Docs]` | Listo para merge |

## Historial de Cambios (Changelog)
### v1.1.0 — 2026-12-14
- **Notificaciones SMTP (Brevo):** Envío no bloqueante al correo del cliente (`customerContact`) en `PENDIENTE` (código `TRZ-...`, ítems y notas), `LISTO` y `ENTREGADO` (enlace único de calificación), con soporte de puerto `2525`.
- **Calificación de Pedidos:** Soporte en SQLite (`ratingToken`, `ratingScore`, `ratingComment`, `ratedAt`), endpoints `GET/POST /api/orders/rate/:token`, modal de calificación y visualización en Seguimiento y Admin.
- **Dashboard Admin Dinámico:** Métricas en tiempo real, banner de alerta por stock agotado/bajo y gráficas de Pedidos por Estado y Stock por Categoría.
- **QA:** 11/11 pruebas pasando (`tests/ratingAndMail.unit.test.js` agregado).

### v1.0.0 — 2026-12-12
- **Setup y Arquitectura:** Inicialización de repositorio Git (`main` y `feat/trazza-core`), `.gitignore`, `.agent/skills/trazza-rules.md`, `docs/data-model.md` y `docs/issues.md`.
- **Backend y BD:** Esquema SQLite (`products`, `orders`, `order_items`), seed de 8 productos de Trazza, generación de `trackingCode` único (`TRZ-YYYYMMDD-XXXX`), descuento/reintegro de stock y máquina de estados.
- **Frontend:** Interfaz web para cliente (catálogo, filtros, carrito, checkout simple sin pasarela de pago, seguimiento por código) y panel de administración (inventario y cambio de estado).
- **QA y Docs:** 8 pruebas automatizadas/unitarias aprobadas con Vitest + Supertest, `README.md`, `docs/prs-changelog.md` y actualización de `specs.md`.
