require('dotenv').config();
const db = require('../api/db');

async function cleanup() {
  const res = await db.query(
    `DELETE FROM users
     WHERE email LIKE 'pw\\_%@example.com' ESCAPE '\\'
        OR email LIKE 'k6\\_vu\\_%@example.com' ESCAPE '\\'
        OR email LIKE 'ai\\_audit\\_%@example.com' ESCAPE '\\'
        OR email LIKE 'sync\\_audit\\_%@example.com' ESCAPE '\\'`
  );
  console.log('[Cleanup] Removed audit test users:', res.rowCount);
}

cleanup()
  .then(async () => {
    await db.pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[Cleanup] Failed:', err);
    await db.pool.end().catch(() => {});
    process.exit(1);
  });
