import { migrate, closeDb } from '../db.js';

migrate({ log: m => console.log(m) });
console.log('Database is up to date.');
closeDb();
