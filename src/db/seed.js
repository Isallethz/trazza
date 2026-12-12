export const TRAZZA_SEED_PRODUCTS = [
  {
    name: 'Café Espresso Doble',
    description: 'Extracción intensa de grano arábica tostado medio.',
    category: 'Café',
    price: 3.25,
    stock: 25,
    isActive: 1,
  },
  {
    name: 'Latte Artesanal Trazza',
    description: 'Espresso doble con leche vaporizada y arte latte.',
    category: 'Bebidas',
    price: 4.50,
    stock: 20,
    isActive: 1,
  },
  {
    name: 'Cold Brew Vainilla',
    description: 'Infusión en frío de 18 horas con toque de vainilla natural.',
    category: 'Bebidas',
    price: 4.75,
    stock: 15,
    isActive: 1,
  },
  {
    name: 'Croissant de Mantequilla',
    description: 'Hojaldre artesanal horneado cada mañana.',
    category: 'Repostería',
    price: 3.50,
    stock: 18,
    isActive: 1,
  },
  {
    name: 'Roll de Canela Glaseado',
    description: 'Masa suave con canela ceilan y glaseado de queso crema.',
    category: 'Repostería',
    price: 4.00,
    stock: 12,
    isActive: 1,
  },
  {
    name: 'Taza Cerámica Terracota 12oz',
    description: 'Taza artesanal esmaltada a mano en tono terracota.',
    category: 'Tazas',
    price: 14.90,
    stock: 10,
    isActive: 1,
  },
  {
    name: 'Taza Minimalista Crema 10oz',
    description: 'Cerámica de alta temperatura con acabado mate.',
    category: 'Tazas',
    price: 13.50,
    stock: 8,
    isActive: 1,
  },
  {
    name: 'Café Molido Origen Boquete 250g',
    description: 'Bolsa de café de altura con notas a chocolate y cítricos.',
    category: 'Café',
    price: 11.00,
    stock: 14,
    isActive: 1,
  },
];

export function seedProducts(db) {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM products').get();
  if (count > 0) return 0;

  const now = new Date().toISOString();
  const insert = db.prepare(`
    INSERT INTO products (name, description, category, price, stock, isActive, createdAt, updatedAt)
    VALUES (@name, @description, @category, @price, @stock, @isActive, @createdAt, @updatedAt)
  `);

  const insertMany = db.transaction((items) => {
    for (const item of items) {
      insert.run({ ...item, createdAt: now, updatedAt: now });
    }
  });

  insertMany(TRAZZA_SEED_PRODUCTS);
  return TRAZZA_SEED_PRODUCTS.length;
}
