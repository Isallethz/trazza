import crypto from 'node:crypto';

export const ORDER_STATUSES = [
  'PENDIENTE',
  'CONFIRMADO',
  'EN_PREPARACION',
  'LISTO',
  'ENTREGADO',
  'CANCELADO',
];

export const VALID_TRANSITIONS = {
  PENDIENTE: ['CONFIRMADO', 'CANCELADO'],
  CONFIRMADO: ['EN_PREPARACION', 'CANCELADO'],
  EN_PREPARACION: ['LISTO', 'CANCELADO'],
  LISTO: ['ENTREGADO'],
  ENTREGADO: [],
  CANCELADO: [],
};

const RESTORE_STOCK_FROM = new Set(['PENDIENTE', 'CONFIRMADO', 'EN_PREPARACION']);

export class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function generateTrackingCode(db) {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const checkStmt = db.prepare('SELECT 1 FROM orders WHERE trackingCode = ?');

  for (let i = 0; i < 10; i++) {
    const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
    const code = `TRZ-${datePart}-${rand}`;
    if (!checkStmt.get(code)) {
      return code;
    }
  }
  throw new AppError('No se pudo generar un código de seguimiento único', 500);
}

export function createOrder(db, { customerName, customerContact, notes = '', items }) {
  if (!customerName || !String(customerName).trim()) {
    throw new AppError('El nombre del cliente es obligatorio', 400);
  }
  if (!customerContact || !String(customerContact).trim()) {
    throw new AppError('El contacto del cliente es obligatorio', 400);
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError('El carrito debe contener al menos un producto', 400);
  }

  const runTransaction = db.transaction(() => {
    const getProduct = db.prepare('SELECT * FROM products WHERE id = ?');
    const decrementStock = db.prepare(
      'UPDATE products SET stock = stock - ?, updatedAt = ? WHERE id = ? AND stock >= ?'
    );

    const now = new Date().toISOString();
    let totalAmount = 0;
    const preparedItems = [];

    for (const item of items) {
      const productId = Number(item.productId);
      const quantity = Number(item.quantity);

      if (!Number.isInteger(productId) || productId <= 0) {
        throw new AppError('productId inválido', 400);
      }
      if (!Number.isInteger(quantity) || quantity < 1) {
        throw new AppError('La cantidad debe ser un entero mayor o igual a 1', 400);
      }

      const product = getProduct.get(productId);
      if (!product || !product.isActive) {
        throw new AppError(`Producto no disponible (ID ${productId})`, 400);
      }
      if (quantity > product.stock) {
        throw new AppError(
          `Stock insuficiente para "${product.name}". Disponible: ${product.stock}`,
          400
        );
      }

      const result = decrementStock.run(quantity, now, product.id, quantity);
      if (result.changes === 0) {
        throw new AppError(`Stock insuficiente para "${product.name}"`, 400);
      }

      const subtotal = Number((product.price * quantity).toFixed(2));
      totalAmount = Number((totalAmount + subtotal).toFixed(2));

      preparedItems.push({
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceSnapshot: product.price,
        quantity,
        subtotal,
      });
    }

    const trackingCode = generateTrackingCode(db);
    const insertOrder = db.prepare(`
      INSERT INTO orders (trackingCode, customerName, customerContact, notes, status, totalAmount, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, 'PENDIENTE', ?, ?, ?)
    `);

    const orderResult = insertOrder.run(
      trackingCode,
      String(customerName).trim(),
      String(customerContact).trim(),
      String(notes || '').trim(),
      totalAmount,
      now,
      now
    );

    const orderId = orderResult.lastInsertRowid;
    const insertItem = db.prepare(`
      INSERT INTO order_items (orderId, productId, productNameSnapshot, unitPriceSnapshot, quantity, subtotal)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const item of preparedItems) {
      insertItem.run(
        orderId,
        item.productId,
        item.productNameSnapshot,
        item.unitPriceSnapshot,
        item.quantity,
        item.subtotal
      );
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    const orderItems = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(orderId);
    return { ...order, items: orderItems };
  });

  return runTransaction();
}

export function getOrderByTrackingCode(db, trackingCode) {
  const order = db
    .prepare('SELECT * FROM orders WHERE trackingCode = ?')
    .get(String(trackingCode).trim().toUpperCase());
  if (!order) return null;

  const items = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(order.id);
  return { ...order, items };
}

export function updateOrderStatus(db, orderId, newStatus) {
  if (!ORDER_STATUSES.includes(newStatus)) {
    throw new AppError(`Estado inválido: ${newStatus}`, 400);
  }

  const runTransaction = db.transaction(() => {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    if (!order) {
      throw new AppError('Pedido no encontrado', 404);
    }

    const allowed = VALID_TRANSITIONS[order.status] || [];
    if (!allowed.includes(newStatus)) {
      throw new AppError(
        `Transición no permitida de ${order.status} a ${newStatus}`,
        400
      );
    }

    const now = new Date().toISOString();
    const ratingToken =
      newStatus === 'ENTREGADO' && !order.ratingToken
        ? crypto.randomBytes(12).toString('hex')
        : order.ratingToken;

    db.prepare('UPDATE orders SET status = ?, ratingToken = ?, updatedAt = ? WHERE id = ?').run(
      newStatus,
      ratingToken,
      now,
      order.id
    );

    if (newStatus === 'CANCELADO' && RESTORE_STOCK_FROM.has(order.status)) {
      const items = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(order.id);
      const restoreStock = db.prepare(
        'UPDATE products SET stock = stock + ?, updatedAt = ? WHERE id = ?'
      );
      for (const item of items) {
        restoreStock.run(item.quantity, now, item.productId);
      }
    }

    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
    const items = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(order.id);
    return { ...updated, items };
  });

  return runTransaction();
}

export function getOrderByRatingToken(db, token) {
  const order = db
    .prepare('SELECT * FROM orders WHERE ratingToken = ?')
    .get(String(token || '').trim());
  if (!order) return null;
  const items = db.prepare('SELECT * FROM order_items WHERE orderId = ?').all(order.id);
  return { ...order, items };
}

export function submitOrderRating(db, token, { score, comment = '' }) {
  const numScore = Number(score);
  if (!Number.isInteger(numScore) || numScore < 1 || numScore > 5) {
    throw new AppError('La calificación debe ser un entero entre 1 y 5', 400);
  }

  const order = db
    .prepare('SELECT * FROM orders WHERE ratingToken = ?')
    .get(String(token || '').trim());
  if (!order) {
    throw new AppError('Enlace de calificación inválido o no encontrado', 404);
  }
  if (order.ratedAt) {
    throw new AppError('Este pedido ya fue calificado anteriormente', 400);
  }

  const now = new Date().toISOString();
  db.prepare(
    'UPDATE orders SET ratingScore = ?, ratingComment = ?, ratedAt = ?, updatedAt = ? WHERE id = ?'
  ).run(numScore, String(comment || '').trim(), now, now, order.id);

  return db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
}
