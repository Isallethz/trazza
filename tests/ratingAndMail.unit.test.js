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

  it('sends emails to customerContact (not MAIL_FROM) in PENDIENTE, LISTO, and ENTREGADO, and skips phone contacts', async () => {
    const sentMails = [];
    const mockCreateTransport = () => ({
      sendMail: async (mail) => {
        sentMails.push(mail);
      },
    });
    const fakeEnv = {
      SMTP_HOST: 'smtp-relay.brevo.com',
      SMTP_PORT: '587',
      SMTP_USER: 'user@brevo.com',
      SMTP_PASS: 'secret',
      MAIL_FROM: 'Trazza <remitente@trazza.com>',
      APP_BASE_URL: 'http://localhost:3000',
    };

    // 1. PENDIENTE with items & note
    const r1 = await sendOrderStatusEmail(
      {
        trackingCode: 'TRZ-20261214-1111',
        customerName: 'Laura',
        customerContact: 'laura.cliente@gmail.com',
        notes: 'Sin azúcar por favor',
        status: 'PENDIENTE',
        totalAmount: 7.75,
        items: [{ quantity: 1, productNameSnapshot: 'Latte Artesanal', subtotal: 4.5 }],
      },
      fakeEnv,
      { createTransport: mockCreateTransport }
    );
    expect(r1.sent).toBe(true);
    expect(sentMails[0].to).toBe('laura.cliente@gmail.com');
    expect(sentMails[0].html).toContain('Latte Artesanal');
    expect(sentMails[0].html).toContain('Sin azúcar por favor');

    // 2. LISTO
    const r2 = await sendOrderStatusEmail(
      {
        trackingCode: 'TRZ-20261214-1111',
        customerName: 'Laura',
        customerContact: 'laura.cliente@gmail.com',
        status: 'LISTO',
        totalAmount: 7.75,
      },
      fakeEnv,
      { createTransport: mockCreateTransport }
    );
    expect(r2.sent).toBe(true);
    expect(sentMails[1].to).toBe('laura.cliente@gmail.com');
    expect(sentMails[1].subject).toContain('LISTO');

    // 3. ENTREGADO
    const r3 = await sendOrderStatusEmail(
      {
        trackingCode: 'TRZ-20261214-1111',
        customerName: 'Laura',
        customerContact: 'laura.cliente@gmail.com',
        status: 'ENTREGADO',
        ratingToken: 'tok123',
        totalAmount: 7.75,
      },
      fakeEnv,
      { createTransport: mockCreateTransport }
    );
    expect(r3.sent).toBe(true);
    expect(sentMails[2].to).toBe('laura.cliente@gmail.com');
    expect(sentMails[2].html).toContain('?rate=tok123');

    // 4. Phone-only contact skips SMTP without error
    const rPhone = await sendOrderStatusEmail(
      {
        trackingCode: 'TRZ-20261214-2222',
        customerName: 'Pedro',
        customerContact: '6000-1234',
        status: 'PENDIENTE',
        totalAmount: 3.25,
      },
      fakeEnv,
      { createTransport: mockCreateTransport }
    );
    expect(rPhone.sent).toBe(false);
    expect(rPhone.reason).toContain('correo válido');
    expect(sentMails.length).toBe(3);
  });
});
