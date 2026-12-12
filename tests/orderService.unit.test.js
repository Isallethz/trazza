import { describe, it, expect, beforeEach } from 'vitest';
import { createDatabase } from '../src/db/database.js';
import { seedProducts } from '../src/db/seed.js';
import {
  generateTrackingCode,
  createOrder,
  getOrderByTrackingCode,
  updateOrderStatus,
  AppError,
} from '../src/services/orderService.js';

describe('Unit: orderService', () => {
  let db;

  beforeEach(() => {
    db = createDatabase(':memory:');
    seedProducts(db);
  });

  it('generateTrackingCode returns unique TRZ-YYYYMMDD-XXXX format', () => {
    const code1 = generateTrackingCode(db);
    const code2 = generateTrackingCode(db);
    expect(code1).toMatch(/^TRZ-\d{8}-[A-F0-9]{4}$/);
    expect(code2).toMatch(/^TRZ-\d{8}-[A-F0-9]{4}$/);
    expect(code1).not.toBe(code2);
  });

  it('createOrder rejects empty cart or missing customer info', () => {
    expect(() =>
      createOrder(db, { customerName: '', customerContact: '123', items: [{ productId: 1, quantity: 1 }] })
    ).toThrow(AppError);

    expect(() =>
      createOrder(db, { customerName: 'Ana', customerContact: '123', items: [] })
    ).toThrow(AppError);
  });

  it('updateOrderStatus enforces state machine and preserves historical snapshot', () => {
    const order = createOrder(db, {
      customerName: 'Carlos',
      customerContact: 'carlos@trazza.com',
      items: [{ productId: 1, quantity: 1 }],
    });

    // Modify product price & name after order creation
    db.prepare('UPDATE products SET name = ?, price = ? WHERE id = 1').run('Nuevo Nombre', 99.99);

    const fetched = getOrderByTrackingCode(db, order.trackingCode);
    expect(fetched.items[0].productNameSnapshot).toBe('Café Espresso Doble');
    expect(fetched.items[0].unitPriceSnapshot).toBe(3.25);

    // Valid progression: PENDIENTE -> CONFIRMADO -> EN_PREPARACION -> LISTO -> ENTREGADO
    expect(updateOrderStatus(db, order.id, 'CONFIRMADO').status).toBe('CONFIRMADO');
    expect(updateOrderStatus(db, order.id, 'EN_PREPARACION').status).toBe('EN_PREPARACION');
    expect(updateOrderStatus(db, order.id, 'LISTO').status).toBe('LISTO');
    expect(updateOrderStatus(db, order.id, 'ENTREGADO').status).toBe('ENTREGADO');

    // Cannot cancel after ENTREGADO
    expect(() => updateOrderStatus(db, order.id, 'CANCELADO')).toThrow(AppError);
  });
});
