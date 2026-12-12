import Database from 'better-sqlite3';

export function createDatabase(dbPath = 'trazza.db') {
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      price REAL NOT NULL CHECK(price >= 0),
      stock INTEGER NOT NULL DEFAULT 0 CHECK(stock >= 0),
      isActive INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      trackingCode TEXT NOT NULL UNIQUE,
      customerName TEXT NOT NULL,
      customerContact TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'PENDIENTE',
      totalAmount REAL NOT NULL CHECK(totalAmount >= 0),
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      orderId INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      productId INTEGER NOT NULL REFERENCES products(id),
      productNameSnapshot TEXT NOT NULL,
      unitPriceSnapshot REAL NOT NULL,
      quantity INTEGER NOT NULL CHECK(quantity >= 1),
      subtotal REAL NOT NULL
    );
  `);

  return db;
}
