# Skill: Reglas de Negocio y Arquitectura — Trazza

## Propósito
Guía de referencia rápida para los agentes que desarrollan **Trazza** (cafetería y tazas artesanales).

## Reglas Clave
1. **Sin pasarela de pagos ni envíos externos:** Todo pedido inicia en `PENDIENTE`.
2. **Validación de carrito y stock:** `quantity >= 1`, `quantity <= product.stock`, producto activo (`isActive = 1`). El total se calcula en el servidor.
3. **Código de seguimiento único:** Formato `TRZ-YYYYMMDD-XXXX` (4 caracteres alfanuméricos aleatorios en mayúsculas).
4. **Transiciones de estado válidas:**
   - `PENDIENTE` → `CONFIRMADO` | `CANCELADO`
   - `CONFIRMADO` → `EN_PREPARACION` | `CANCELADO`
   - `EN_PREPARACION` → `LISTO` | `CANCELADO`
   - `LISTO` → `ENTREGADO`
   - `ENTREGADO` → (estado final, no permite cambios)
   - `CANCELADO` → (estado final, no permite cambios)
5. **Reintegro de stock:** Si un pedido pasa a `CANCELADO` desde `PENDIENTE`, `CONFIRMADO` o `EN_PREPARACION`, se reintegra el `stock` de cada ítem.
6. **Integridad histórica:** `OrderItem` guarda `productNameSnapshot` y `unitPriceSnapshot`.

## Convención de Commits
- `[AGENTE:Arquitecto]`, `[AGENTE:Backend]`, `[AGENTE:Frontend]`, `[AGENTE:QA]`, `[AGENTE:Docs]`, `[HUMANO]`
