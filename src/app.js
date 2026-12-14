import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AppError,
  createOrder,
  getOrderByTrackingCode,
  updateOrderStatus,
  getOrderByRatingToken,
  submitOrderRating,
} from './services/orderService.js';
import { sendOrderStatusEmail } from './services/mailService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp(db) {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'trazza-api' });
  });

  // GET /api/products?search=&category=&inStock=
  app.get('/api/products', (req, res) => {
    const { search, category, inStock } = req.query;
    const conditions = ['isActive = 1'];
    const params = [];

    if (search && String(search).trim()) {
      conditions.push('(LOWER(name) LIKE ? OR LOWER(description) LIKE ?)');
      const term = `%${String(search).trim().toLowerCase()}%`;
      params.push(term, term);
    }
    if (category && String(category).trim()) {
      conditions.push('LOWER(category) = ?');
      params.push(String(category).trim().toLowerCase());
    }
    if (inStock === 'true' || inStock === '1') {
      conditions.push('stock > 0');
    }

    const sql = `SELECT * FROM products WHERE ${conditions.join(' AND ')} ORDER BY id ASC`;
    const products = db.prepare(sql).all(...params);
    res.json(products);
  });

  // POST /api/orders
  app.post('/api/orders', async (req, res, next) => {
    try {
      const order = createOrder(db, req.body || {});
      const emailStatus = await sendOrderStatusEmail(order);
      res.status(201).json({ ...order, emailStatus });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/orders/track/:trackingCode
  app.get('/api/orders/track/:trackingCode', (req, res) => {
    const order = getOrderByTrackingCode(db, req.params.trackingCode);
    if (!order) {
      return res.status(404).json({ error: 'Pedido no encontrado' });
    }
    res.json(order);
  });

  // GET /api/orders/rate/:token
  app.get('/api/orders/rate/:token', (req, res) => {
    const order = getOrderByRatingToken(db, req.params.token);
    if (!order) {
      return res.status(404).json({ error: 'Enlace de calificación no encontrado' });
    }
    res.json(order);
  });

  // POST /api/orders/rate/:token
  app.post('/api/orders/rate/:token', (req, res, next) => {
    try {
      const updated = submitOrderRating(db, req.params.token, req.body || {});
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  // GET /api/admin/products
  app.get('/api/admin/products', (_req, res) => {
    const products = db.prepare('SELECT * FROM products ORDER BY id ASC').all();
    res.json(products);
  });

  // POST /api/admin/products
  app.post('/api/admin/products', (req, res, next) => {
    try {
      const { name, description = '', category, price, stock = 0, isActive = 1 } = req.body || {};
      if (!name || !String(name).trim()) {
        throw new AppError('El nombre del producto es obligatorio', 400);
      }
      if (!category || !String(category).trim()) {
        throw new AppError('La categoría es obligatoria', 400);
      }
      const numPrice = Number(price);
      const numStock = Number(stock);
      if (Number.isNaN(numPrice) || numPrice < 0) {
        throw new AppError('El precio debe ser mayor o igual a 0', 400);
      }
      if (!Number.isInteger(numStock) || numStock < 0) {
        throw new AppError('El stock debe ser un entero mayor o igual a 0', 400);
      }

      const now = new Date().toISOString();
      const result = db
        .prepare(
          `INSERT INTO products (name, description, category, price, stock, isActive, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          String(name).trim(),
          String(description).trim(),
          String(category).trim(),
          numPrice,
          numStock,
          isActive ? 1 : 0,
          now,
          now
        );

      const created = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  // PATCH /api/admin/products/:id
  app.patch('/api/admin/products/:id', (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
      if (!existing) {
        throw new AppError('Producto no encontrado', 404);
      }

      const { name, description, category, price, stock, isActive } = req.body || {};
      const nextName = name !== undefined ? String(name).trim() : existing.name;
      const nextDesc = description !== undefined ? String(description).trim() : existing.description;
      const nextCategory = category !== undefined ? String(category).trim() : existing.category;
      const nextPrice = price !== undefined ? Number(price) : existing.price;
      const nextStock = stock !== undefined ? Number(stock) : existing.stock;
      const nextActive = isActive !== undefined ? (isActive ? 1 : 0) : existing.isActive;

      if (!nextName) throw new AppError('El nombre no puede estar vacío', 400);
      if (!nextCategory) throw new AppError('La categoría no puede estar vacía', 400);
      if (Number.isNaN(nextPrice) || nextPrice < 0) throw new AppError('Precio inválido', 400);
      if (!Number.isInteger(nextStock) || nextStock < 0) throw new AppError('Stock inválido', 400);

      const now = new Date().toISOString();
      db.prepare(
        `UPDATE products
         SET name = ?, description = ?, category = ?, price = ?, stock = ?, isActive = ?, updatedAt = ?
         WHERE id = ?`
      ).run(nextName, nextDesc, nextCategory, nextPrice, nextStock, nextActive, now, id);

      const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  // GET /api/admin/orders?status=
  app.get('/api/admin/orders', (req, res) => {
    const { status } = req.query;
    let orders;
    if (status && String(status).trim()) {
      orders = db
        .prepare('SELECT * FROM orders WHERE status = ? ORDER BY id DESC')
        .all(String(status).trim().toUpperCase());
    } else {
      orders = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
    }

    const getItems = db.prepare('SELECT * FROM order_items WHERE orderId = ?');
    const enriched = orders.map((o) => ({ ...o, items: getItems.all(o.id) }));
    res.json(enriched);
  });

  // PATCH /api/admin/orders/:id/status
  app.patch('/api/admin/orders/:id/status', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const { status } = req.body || {};
      const updated = updateOrderStatus(db, id, status);
      let emailStatus = null;
      if (status === 'LISTO' || status === 'ENTREGADO') {
        emailStatus = await sendOrderStatusEmail(updated);
      }
      res.json({ ...updated, emailStatus });
    } catch (err) {
      next(err);
    }
  });

  // Error handler
  app.use((err, _req, res, _next) => {
    const status = err.statusCode || 500;
    res.status(status).json({ error: err.message || 'Error interno del servidor' });
  });

  return app;
}
