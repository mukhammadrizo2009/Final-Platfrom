import { connectDb, db } from './db.js';
import { runMigrations } from './schema.js';
import { seedIfEmpty } from './seed.js';

await connectDb();
await runMigrations();
await seedIfEmpty();
await db.close();
console.log('Seed finished.');
