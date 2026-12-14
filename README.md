# Trazza — Catálogo y Gestión de Pedidos

Aplicación web para **Trazza** (emprendimiento de cafetería y tazas artesanales) desarrollada con enfoque multiagente para el curso **Tópicos Especiales II (U.T.P. - F.I.S.C.)**.

## Stack Tecnológico
- **Backend:** Node.js + Express (`src/app.js`, `src/server.js`)
- **Base de Datos:** SQLite con `better-sqlite3` (`src/db/database.js`, `src/db/seed.js`)
- **Frontend:** HTML5, CSS3 y JavaScript Vanilla (`public/`)
- **Pruebas:** Vitest + Supertest (`tests/`)

> **Nota sobre MCP / IA en Runtime:** La aplicación no integra llamadas a LLMs en tiempo de ejecución; la IA generativa y los roles multiagente se utilizaron en el ciclo de desarrollo (arquitectura, backend, frontend, QA y documentación).

## Instalación y Ejecución
```bash
npm install
npm start
```
La aplicación estará disponible en `http://localhost:3000`.

## Pruebas Automatizadas y Unitarias
```bash
npm test
```
Ejecuta pruebas unitarias (`tests/orderService.unit.test.js`) y pruebas de integración/API (`tests/api.test.js`).

## Endpoints Principales
- `GET /api/products?search=&category=&inStock=` — Catálogo y filtros.
- `POST /api/orders` — Crea pedido en `PENDIENTE`, descuenta stock y retorna `trackingCode` único.
- `GET /api/orders/track/:trackingCode` — Consulta estado e ítems por código de seguimiento.
- `GET /api/admin/products` | `POST /api/admin/products` | `PATCH /api/admin/products/:id` — Gestión de inventario.
- `GET /api/admin/orders?status=` | `PATCH /api/admin/orders/:id/status` — Gestión de estados de pedidos.

## Documentación Adicional y Entregables
- **Carpeta de Entregables Vigentes (`documentos-entregables/`):** Contiene la última versión organizada de todos los artefactos del proyecto:
  - `01-git-ramas-issues-prs.md` — Evidencia de ramas, issues, commits y PRs.
  - `02-specs.md` — Especificación completa, reglas de negocio, API y AI Log.
  - `03-modelo-de-datos.md` — Modelo de datos final (`products`, `orders`, `order_items`).
  - `04-arquitectura-final.md`, `04-arquitectura-inicial.png`, `04-arquitectura-final.png`, `04-arquitectura-diagrama.png` — Diagramas de arquitectura inicial, final y comparativa.
  - `05-pruebas-automatizadas.md` — Cobertura y resultado vigente (`11/11` pruebas).
  - `06-historial-de-cambios.md` — Changelog (`v1.0.0` → `v1.1.0`).
  - `07-ai-development-log.md` / `.docx` — Registro de desarrollo multiagente.
  - `08-informe-funcionamiento.docx` — Informe práctico de funcionamiento.
  - `09-presentacion-trazza.pptx` — Presentación ejecutiva (5 láminas).
- [Especificación y AI Log](specs.md)
- [Modelo de Datos](docs/data-model.md)
- [Issues Base](docs/issues.md)
- [PRs e Historial de Cambios](docs/prs-changelog.md)
- [Skill de Reglas de Negocio](.agent/skills/trazza-rules.md)
