require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('../api/db');

async function runMigration() {
  console.log('[Migrate] Applying PostgreSQL schema...');
  const sql = fs.readFileSync(path.join(__dirname, '..', 'migrations', '001_schema.sql'), 'utf8');
  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(Boolean);

  for (const stmt of statements) {
    await db.query(stmt);
  }

  console.log('[Migrate] Complete!');
}

if (require.main === module) {
  runMigration()
    .then(async () => {
      await db.pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[Migrate] Error:', err);
      await db.pool.end().catch(() => {});
      process.exit(1);
    });
}

module.exports = { runMigration };
