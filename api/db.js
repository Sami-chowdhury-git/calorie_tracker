const { Pool } = require('pg');

const rawUrl = (
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.NEON_DATABASE_URL ||
  ''
).trim();

function sanitizeConnectionString(urlStr) {
  if (!urlStr) return '';
  try {
    const parsed = new URL(urlStr);
    parsed.searchParams.delete('sslmode');
    parsed.searchParams.delete('channel_binding');
    return parsed.toString();
  } catch {
    return urlStr;
  }
}

const connectionString = sanitizeConnectionString(rawUrl);
const isLocal = /localhost|127\.0\.0\.1/i.test(connectionString);

const pool = new Pool({
  connectionString,
  max: 3,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 10000,
  ssl: isLocal || !connectionString ? false : { rejectUnauthorized: false }
});

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email))`,
  `CREATE TABLE IF NOT EXISTS app_secrets (
    key_name VARCHAR(64) PRIMARY KEY,
    secret_value VARCHAR(128) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at BIGINT NOT NULL,
    revoked SMALLINT NOT NULL DEFAULT 0,
    created_at BIGINT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user_exp ON sessions (user_id, expires_at)`,
  `CREATE TABLE IF NOT EXISTS rate_limits (
    rate_key VARCHAR(128) PRIMARY KEY,
    window_start BIGINT NOT NULL,
    request_count INT NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS profiles (
    user_id VARCHAR(36) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    data JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at_ms BIGINT NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS diary_items (
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_id VARCHAR(64) NOT NULL,
    date_str VARCHAR(10) NOT NULL,
    meal_type VARCHAR(16) NOT NULL,
    data JSONB NOT NULL,
    updated_at BIGINT NOT NULL,
    deleted SMALLINT NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, item_id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_diary_items_user_date ON diary_items (user_id, date_str)`,
  `CREATE INDEX IF NOT EXISTS idx_diary_items_user_updated ON diary_items (user_id, updated_at)`,
  `CREATE TABLE IF NOT EXISTS water_entries (
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    entry_id VARCHAR(64) NOT NULL,
    date_str VARCHAR(10) NOT NULL,
    ml INT NOT NULL,
    logged_at VARCHAR(40) NOT NULL,
    updated_at BIGINT NOT NULL,
    deleted SMALLINT NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, entry_id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_water_user_date ON water_entries (user_id, date_str)`,
  `CREATE INDEX IF NOT EXISTS idx_water_user_updated ON water_entries (user_id, updated_at)`,
  `CREATE TABLE IF NOT EXISTS weight_logs (
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date_str VARCHAR(10) NOT NULL,
    weight NUMERIC(6,2) NOT NULL,
    updated_at_ms BIGINT NOT NULL DEFAULT 0,
    deleted SMALLINT NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, date_str)
  )`,
  `CREATE TABLE IF NOT EXISTS user_stats (
    user_id VARCHAR(36) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    streaks JSONB DEFAULT NULL,
    achievements JSONB DEFAULT NULL,
    counters JSONB DEFAULT NULL,
    food_freq JSONB DEFAULT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at_ms BIGINT NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS coach_threads (
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    conv_id VARCHAR(64) NOT NULL,
    title VARCHAR(160) NOT NULL,
    messages JSONB NOT NULL,
    active_flag SMALLINT NOT NULL DEFAULT 0,
    updated_at BIGINT NOT NULL,
    deleted SMALLINT NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, conv_id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_coach_threads_user_updated ON coach_threads (user_id, updated_at)`
];

let schemaPromise = null;

function ensureBaseSchema() {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      for (const stmt of SCHEMA_STATEMENTS) {
        await pool.query(stmt);
      }
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  ensureBaseSchema
};
