import { closeDb, initDb } from './connection.js';
import { seedDatabase } from './seed.js';

initDb();
const result = seedDatabase({ force: true });
console.log('Seed restablecido:', result);
closeDb();
