'use strict';
// Applies the SQL files in ./migrations in name order, once each.
// Applied migrations are recorded in the `_linky_migrations` table.
const fs = require('fs');
const path = require('path');
const mariadb = require('mariadb');

function connectionConfig() {
  const url = new URL(process.env.DATABASE_URL);
  return {
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    multipleStatements: true,
  };
}

async function migrate({ log = console.log } = {}) {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  const dir = path.join(__dirname, 'migrations');
  const names = fs
    .readdirSync(dir)
    .filter((n) => fs.existsSync(path.join(dir, n, 'migration.sql')))
    .sort();

  const conn = await mariadb.createConnection(connectionConfig());
  try {
    await conn.query(
      'CREATE TABLE IF NOT EXISTS `_linky_migrations` (`name` VARCHAR(255) NOT NULL PRIMARY KEY, `appliedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3))'
    );
    const rows = await conn.query('SELECT `name` FROM `_linky_migrations`');
    const applied = new Set(rows.map((r) => r.name));
    let count = 0;
    for (const name of names) {
      if (applied.has(name)) continue;
      const sql = fs.readFileSync(path.join(dir, name, 'migration.sql'), 'utf8');
      log(`[migrate] applying ${name}`);
      await conn.query(sql);
      await conn.query('INSERT INTO `_linky_migrations` (`name`) VALUES (?)', [name]);
      count += 1;
    }
    log(`[migrate] done, ${count} new, ${names.length} total`);
  } finally {
    await conn.end();
  }
}

module.exports = { migrate };

if (require.main === module) {
  migrate().catch((err) => {
    console.error('[migrate] failed:', err.message);
    process.exit(1);
  });
}
