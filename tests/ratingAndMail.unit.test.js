import { describe, it, expect, beforeEach } from 'vitest';
import { createDatabase } from '../src/db/database.js';
import { seedProducts } from '../src/db/seed.js';
import {
  createOrder,
  updateOrderStatus,
  submitOrderRating,
  AppError,
} from '../src/services/orderService.js';
import { sendOrderStatusEmail } from '../src/services/mailService.js';

describe('Unit: rating and mailService', () => {
  let db;

  beforeEach(() => {
    db = createDatabase(':memory:');
    seedProducts(db);
  });

  it('generates ratingToken on ENTREGADO and allows one rating per order', () => {
    const order = createOrder(db, {
      customerName: 'Sofía',
      customerContact: 'sofia@example.com',
      items: [{ productId: 1, quantity: 1 }],
    });

    updateOrderStatus(db, order.id, 'CONFIRMADO');
    updateOrderStatus(db, order.id, 'EN_PREPARACION');
    updateOrderStatus(db, order.id, 'LISTO');
    const delivered = updateOrderStatus(db, order.id, 'ENTREGADO');

    expect(delivered.ratingToken).toBeTruthy();

    const rated = submitOrderRating(db, delivered.ratingToken, {
      score: 5,
      comment: 'Excelente taza y café',
    });
    expect(rated.ratingScore).toBe(5);
    expect(rated.ratingComment).toBe('Excelente taza y café');

    expect(() =>
      submitOrderRating(db, delivered.ratingToken, { score: 4 })
    ).toThrow(AppError);
  });

  it('sendOrderStatusEmail fails gracefully when SMTP credentials are missing', async () => {
    const res = await sendOrderStatusEmail(
      {
        trackingCode: 'TRZ-20261214-ABCD',
        customerName: 'Sofía',
        customerContact: 'sofia@example.com',
        status: 'LISTO',
        totalAmount: 3.25,
      },
      {}
    );
    expect(res.sent).toBe(false);
    expect(res.reason).toContain('SMTP');
  });
});
