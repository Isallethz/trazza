# Evidencia Git: Ramas, Issues, Commits y PRs — Trazza

- **Repositorio Remoto:** https://github.com/Isallethz/trazza
- **Ramas:** `main` (producción/entrega) y `feat/trazza-core` (desarrollo inicial, fusionada mediante fast-forward).
- **Issues en GitHub:**
  - #1: Setup inicial, Git, rama de trabajo, skills y modelo de datos
  - #2: Base de datos SQLite, seed de Trazza y lógica de negocio
  - #3: API de catálogo, filtros, pedidos, seguimiento y admin
  - #4: Interfaz web de cliente y panel de administración
  - #5: Pruebas unitarias, automatizadas, README y AI Log
- **Pull Request:** PR #6 (`feat/trazza-core` → `main`).
- **Commits identificables:** Todos los commits usan prefijos `[AGENTE:Arquitecto]`, `[AGENTE:Backend]`, `[AGENTE:Frontend]`, `[AGENTE:Fullstack]`, `[AGENTE:QA]` y `[AGENTE:Docs]`, junto con la dirección `[HUMANO]`.
- **Seguridad:** `.env` está estrictamente ignorado en `.gitignore`; solo se incluye `.env.example` sin secretos.
