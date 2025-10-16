import { mkdirSync } from 'fs';
import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = join(__dirname, '../.data');

// Ensure .data directory exists
try {
  mkdirSync(dataDir, { recursive: true });
  console.log('✓ Created .data directory');
} catch (err) {
  // Directory already exists
}

// Import and initialize DB
const { initDb, migrateDb, seedDb } = await import('../src/lib/db.js');

initDb();
console.log('✓ Database schema initialized');

migrateDb();
console.log('✓ Database migration completed');

seedDb();

console.log('\n✅ Database ready at .data/quiz.db\n');
