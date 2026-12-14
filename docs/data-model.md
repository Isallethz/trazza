# Modelo de Datos — Trazza

Motor: **SQLite** (`better-sqlite3`).

## Tablas

### 1. `products` (`Producto`)
| Campo | Tipo | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Identificador único |
| `name` | TEXT | NOT NULL | Nombre del producto |
| `description` | TEXT | NOT NULL DEFAULT '' | Descripción |
| `category` | TEXT | NOT NULL | Categoría (`Café`, `Bebidas`, `Repostería`, `Tazas`) |
| `price` | REAL | NOT NULL CHECK(price >= 0) | Precio unitario |
| `stock` | INTEGER | NOT NULL DEFAULT 0 CHECK(stock >= 0) | Stock disponible |
| `isActive` | INTEGER | NOT NULL DEFAULT 1 | `1` activo, `0` inactivo |
| `createdAt` | TEXT | NOT NULL | ISO-8601 |
| `updatedAt` | TEXT | NOT NULL | ISO-8601 |

### 2. `orders` (`Pedido`)
| Campo | Tipo | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Identificador único |
| `trackingCode` | TEXT | NOT NULL UNIQUE | Ej. `TRZ-20261212-A1B2` |
| `customerName` | TEXT | NOT NULL | Nombre del cliente |
| `customerContact` | TEXT | NOT NULL | Teléfono o correo |
| `notes` | TEXT | NOT NULL DEFAULT '' | Notas del pedido |
| `status` | TEXT | NOT NULL DEFAULT 'PENDIENTE' | `PENDIENTE`, `CONFIRMADO`, `EN_PREPARACION`, `LISTO`, `ENTREGADO`, `CANCELADO` |
| `totalAmount` | REAL | NOT NULL CHECK(totalAmount >= 0) | Total calculado en servidor |
| `ratingToken` | TEXT | NULLABLE | Token único para calificar al entregar |
| `ratingScore` | INTEGER | NULLABLE | Calificación de 1 a 5 estrellas |
| `ratingComment` | TEXT | NULLABLE | Comentario opcional del cliente |
| `ratedAt` | TEXT | NULLABLE | ISO-8601 de la calificación |
| `createdAt` | TEXT | NOT NULL | ISO-8601 |
| `updatedAt` | TEXT | NOT NULL | ISO-8601 |

### 3. `order_items` (`DetallePedido`)
| Campo | Tipo | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Identificador único |
| `orderId` | INTEGER | NOT NULL REFERENCES orders(id) ON DELETE CASCADE | Pedido asociado |
| `productId` | INTEGER | NOT NULL REFERENCES products(id) | Producto original |
| `productNameSnapshot` | TEXT | NOT NULL | Nombre al momento de compra |
| `unitPriceSnapshot` | REAL | NOT NULL | Precio unitario al momento de compra |
| `quantity` | INTEGER | NOT NULL CHECK(quantity >= 1) | Cantidad solicitada |
| `subtotal` | REAL | NOT NULL | `unitPriceSnapshot * quantity` |
