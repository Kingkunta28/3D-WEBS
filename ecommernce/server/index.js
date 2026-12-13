import { config } from './config.js';
import { migrate } from './db.js';
import { createApp } from './app.js';
import { purgeExpiredSessions } from './auth.js';
import { q } from './db.js';

migrate({ log: m => console.log(`[db] ${m}`) });
purgeExpiredSessions();
setInterval(purgeExpiredSessions, 6 * 3600 * 1000).unref();

if (!q.get('SELECT 1 FROM admin_users LIMIT 1')) {
  console.warn('[setup] No administrator exists yet. Run `npm run create-admin` (or `npm run seed`) to create one.');
}

const app = createApp();
app.listen(config.port, () => {
  console.log(`VirtualFit running at http://localhost:${config.port}  (admin: /admin)`);
});
