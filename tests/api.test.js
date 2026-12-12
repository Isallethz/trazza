import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createDatabase } from '../src/db/database.js';
import { seedProducts } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

describe('Trazza API — Pasos 1 y 2', () => {
  let db;
  let app;

  beforeEach(() => {
    db = createDatabase(':memory:');
    seedProducts(db);
    app = createApp(db);
  });

  it('GET /api/products filters by category, search, and inStock', async () => {
    const all = await request(app).get('/api/products');
    expect(all.status).toBe(200);
    expect(all.body.length).toBe(8);

    const tazas = await request(app).get('/api/products?category=Tazas');
    expect(tazas.status).toBe(200);
    expect(tazas.body.length).toBe(2);

    const search = await request(app).get('/api/products?search=espresso');
    expect(search.status).toBe(200);
    expect(search.body.length).toBe(2);
    expect(search.body[0].name).toContain('Espresso');
  });

  it('POST /api/orders creates order in PENDIENTE, generates trackingCode, and deducts stock', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({
        customerName: 'Ana Pérez',
        customerContact: '6000-1234',
        notes: 'Sin azúcar',
        items: [{ productId: 1, quantity: 2 }],
      });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('PENDIENTE');
    expect(res.body.trackingCode).toMatch(/^TRZ-\d{8}-[A-F0-9]{4}$/);
    expect(res.body.totalAmount).toBe(6.5);

    const track = await request(app).get(`/api/orders/track/${res.body.trackingCode}`);
    expect(track.status).toBe(200);
    expect(track.body.items.length).toBe(1);

    const product = db.prepare('SELECT stock FROM products WHERE id = 1').get();
    expect(product.stock).toBe(23);
  });

  it('POST /api/orders blocks quantity > stock or < 1', async () => {
    const tooMany = await request(app)
      .post('/api/orders')
      .send({
        customerName: 'Luis',
        customerContact: 'luis@example.com',
        items: [{ productId: 1, quantity: 999 }],
      });
    expect(tooMany.status).toBe(400);

    const zero = await request(app)
      .post('/api/orders')
      .send({
        customerName: 'Luis',
        customerContact: 'luis@example.com',
        items: [{ productId: 1, quantity: 0 }],
      });
    expect(zero.status).toBe(400);
  });

  it('PATCH /api/admin/orders/:id/status validates transitions and restores stock on CANCELADO', async () => {
    const orderRes = await request(app)
      .post('/api/orders')
      .send({
        customerName: 'María',
        customerContact: '6111-2222',
        items: [{ productId: 1, quantity: 3 }],
      });

    const orderId = orderRes.body.id;
    expect(db.prepare('SELECT stock FROM products WHERE id = 1').get().stock).toBe(22);

    const cancelRes = await request(app)
      .patch(`/api/admin/orders/${orderId}/status`)
      .send({ status: 'CANCELADO' });

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe('CANCELADO');
    expect(db.prepare('SELECT stock FROM products WHERE id = 1').get().stock).toBe(25);

    const invalidRes = await request(app)
      .patch(`/api/admin/orders/${orderId}/status`)
      .send({ status: 'ENTREGADO' });
    expect(invalidRes.status).toBe(400);
  });

  it('GET /api/orders/track/:trackingCode returns 404 for unknown code', async () => {
    const res = await request(app).get('/api/orders/track/TRZ-00000000-XXXX');
    expect(res.status).toBe(404);
  });
});
