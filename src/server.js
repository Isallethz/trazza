import 'dotenv/config';
import { createDatabase } from './db/database.js';
import { seedProducts } from './db/seed.js';
import { createApp } from './app.js';

const PORT = process.env.PORT || 3000;
const db = createDatabase('trazza.db');
seedProducts(db);

const app = createApp(db);
app.listen(PORT, () => {
  console.log(`Trazza API listening on http://localhost:${PORT}`);
});
