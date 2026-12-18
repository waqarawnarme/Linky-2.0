'use strict';
// Applies the SQL files in ./migrations in name order, once each, to the
// SQLite database named by DATABASE_URL (file:/path/to/linky.db).
// Applied migrations are recorded in the `_linky_migrations` table.
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

function dbPath(url = process.env.DATABASE_URL) {
  if (!url) throw new Error('DATABASE_URL is not set');
  if (!url.startsWith('file:'))
    throw new Error('DATABASE_URL must start with file:');
  return url.slice('file:'.length);
}

function migrate({ log = console.log } = {}) {
  const file = dbPath();
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const dir = path.join(__dirname, 'migrations');
  const names = fs
    .readdirSync(dir)
    .filter((n) => fs.existsSync(path.join(dir, n, 'migration.sql')))
    .sort();

  const db = new Database(file);
  try {
    db.pragma('journal_mode = WAL');
    db.exec(
      'CREATE TABLE IF NOT EXISTS "_linky_migrations" ("name" TEXT NOT NULL PRIMARY KEY, "appliedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)'
    );
    const applied = new Set(
      db
        .prepare('SELECT "name" FROM "_linky_migrations"')
        .all()
        .map((r) => r.name)
    );
    const record = db.prepare(
      'INSERT INTO "_linky_migrations" ("name") VALUES (?)'
    );
    let count = 0;
    for (const name of names) {
      if (applied.has(name)) continue;
      const sql = fs.readFileSync(
        path.join(dir, name, 'migration.sql'),
        'utf8'
      );
      log(`[migrate] applying ${name}`);
      db.transaction(() => {
        db.exec(sql);
        record.run(name);
      })();
      count += 1;
    }
    log(`[migrate] done, ${count} new, ${names.length} total`);
  } finally {
    db.close();
  }
}

// Copies the database to <data dir>/backups, keeping the newest `keep` copies.
async function backup({ keep = 7, log = console.log } = {}) {
  const file = path.resolve(dbPath());
  if (!fs.existsSync(file)) return;
  const dir = path.join(path.dirname(file), 'backups');
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const target = path.join(dir, `linky-${stamp}.db`);
  const db = new Database(file, { readonly: true });
  try {
    await db.backup(target);
  } finally {
    db.close();
  }
  const old = fs
    .readdirSync(dir)
    .filter((n) => n.endsWith('.db'))
    .sort()
    .slice(0, -keep);
  for (const n of old) fs.unlinkSync(path.join(dir, n));
  log(`[backup] saved ${path.basename(target)}`);
}

module.exports = { migrate, backup };

if (require.main === module) {
  try {
    migrate();
  } catch (err) {
    console.error('[migrate] failed:', err.message);
    process.exit(1);
  }
}
