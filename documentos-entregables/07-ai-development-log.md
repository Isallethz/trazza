# AI Development Log — Trazza

Registro completo del desarrollo asistido por IA con enfoque multiagente para **Trazza**, detallando roles, decisiones clave, reparto Humano vs. Agente y control de calidad.

## 1. Registro Cronológico por Rol

| Fecha/Hora | Rol / Agente | Modelo / Herramienta | Tarea / Prompt Resumen | Decisión / Resultado Clave | Autoría |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-12-12 | Director | — | Definición de Trazza, alcance sin pago/envío, dirección editorial y validación final | Alcance cerrado, aprobación de diseño y control de calidad | Humano |
| 2026-12-12 13:09 | Arquitecto | Antigravity (Gemini) | Setup Git (`main`, `feat/trazza-core`), skill de reglas (`.agent/skills/trazza-rules.md`), modelo de datos (`docs/data-model.md`) e issues (`docs/issues.md`) | Stack elegido: Node.js + Express + SQLite (`better-sqlite3`) por rapidez y facilidad de prueba | Agente |
| 2026-12-12 13:10 | Backend/DB | Antigravity (Gemini) | Esquema SQLite, seed de 8 productos de Trazza, API REST, descuento/reintegro de stock y `trackingCode` único | Transacciones SQLite para integridad de stock, cálculo de totales en servidor y snapshots históricos | Agente |
| 2026-12-12 13:12 | Frontend | Antigravity (Gemini) | Vistas iniciales de cliente (catálogo, filtros, carrito, checkout simple, seguimiento) y panel admin | Interfaz web Vanilla HTML/CSS/JS servida por Express | Agente |
| 2026-12-12 13:13 | QA/Tests | Antigravity (Gemini) | Pruebas unitarias (`tests/orderService.unit.test.js`) y automatizadas (`tests/api.test.js`) | 8/8 pruebas ejecutadas y aprobadas con Vitest + Supertest | Agente |
| 2026-12-12 13:13 | Docs/Release | Antigravity (Gemini) | `README.md`, `docs/prs-changelog.md`, actualización de `issues.md`, `specs.md` y commits identificables | Documentación trazable y `CHANGELOG` alineado con commits | Agente |
| 2026-12-12 14:20 | Frontend (Evolución) | Antigravity (Gemini) | Home editorial, imágenes locales, login admin separado, modal animado (`TRZ-...` en 1 línea), miniaturas en inventario, filtro por persona e historial acumulado | Rediseño editorial completo y separación clara entre experiencia cliente y operación admin | Agente |

## 2. Reparto Humano vs. Agente y Control de Calidad
- **Humano (`[HUMANO]`):** Define el problema, fija los límites estrictos (sin pasarelas de pago ni envíos), dirige las iteraciones visuales/funcionales y valida cada entrega antes de cerrar.
- **Agentes (`[AGENTE:...]`):** Ejecutan tareas acotadas por especialidad (Arquitecto, Backend, Frontend, QA, Docs) dejando commits etiquetados y evidencia verificable.
- **Control de Calidad:** Ningún cambio se da por terminado sin pasar la suite de pruebas (`npm test`: 8/8 tests en Vitest + Supertest) y revisión de reglas de negocio.
