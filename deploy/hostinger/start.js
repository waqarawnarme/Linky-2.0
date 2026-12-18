'use strict';
/*
 * Linky entry point for Node hosting.
 * Runs three internal servers and one public proxy on $PORT:
 *   /_api/*      -> API (prefix removed)       e.g. /_api/pages/me
 *   /api/auth/*  -> API (unchanged)            sign-up, sign-in, sessions
 *   /, /i/*, /sitemap.xml -> marketing site (Next, basePath /i)
 *   everything else -> editor and public pages (Next)
 */
const http = require('http');
const net = require('net');
const path = require('path');
const { fork } = require('child_process');
const fs = require('fs');
const os = require('os');

// Data lives outside the deployed folder, so redeploys never touch it:
// linky.db (SQLite), backups/, uploads/ and an optional secrets.env with
// KEY=value lines (AUTH_SECRET, ENCRYPTION_KEY, INTERNAL_API_KEY, ...).
// Variables set on the host win over the file.
const DATA_DIR = process.env.LINKY_DATA_DIR || path.join(os.homedir(), 'linky-data');
function loadServerEnv() {
  const file = process.env.LINKY_SECRETS_FILE || path.join(DATA_DIR, 'secrets.env');
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!m || process.env[m[1]] !== undefined) continue;
      process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
  process.env.DATABASE_URL ||= `file:${path.join(DATA_DIR, 'linky.db')}`;
  process.env.UPLOADS_DIR ||= path.join(DATA_DIR, 'uploads');
}
loadServerEnv();

const { migrate, backup } = require('./migrate');

const PUBLIC_PORT = Number(process.env.PORT || 3000);
const HOST = '127.0.0.1';

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, HOST, () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

const children = [];

function startChild(name, script, cwd, env) {
  const run = () => {
    const child = fork(script, [], {
      cwd,
      env: { ...process.env, ...env },
      stdio: 'inherit',
    });
    child.on('exit', (code, signal) => {
      console.error(`[start] ${name} exited (${code ?? signal}); restarting in 2s`);
      const i = children.indexOf(child);
      if (i >= 0) children.splice(i, 1);
      if (!shuttingDown) setTimeout(run, 2000);
    });
    children.push(child);
  };
  run();
}

let shuttingDown = false;
function shutdown() {
  shuttingDown = true;
  for (const c of children) c.kill('SIGTERM');
  setTimeout(() => process.exit(0), 1500).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// The host may start this app on the first request after a quiet spell, so
// requests can arrive before the internal servers listen. Hold them until the
// target port accepts connections (up to 60 s) instead of failing.
const readyPorts = new Set();
function canConnect(port) {
  return new Promise((resolve) => {
    const s = net.connect({ host: HOST, port }, () => {
      s.destroy();
      resolve(true);
    });
    s.on('error', () => resolve(false));
  });
}
async function waitForPort(port, timeoutMs = 60000) {
  if (readyPorts.has(port)) return true;
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    if (await canConnect(port)) {
      readyPorts.add(port);
      return true;
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

function proxy(req, res, port, targetPath, opts) {
  req.pause();
  waitForPort(port).then(() => forward(req, res, port, targetPath, opts));
}

function forward(req, res, port, targetPath, { isNext = false } = {}) {
  const headers = { ...req.headers };
  headers['x-forwarded-host'] = headers['x-forwarded-host'] || req.headers.host;
  if (isNext) {
    // Next builds internal rewrite URLs from this header; it talks plain http
    // to itself, so an https value makes it fail to reach its own pages.
    delete headers['x-forwarded-proto'];
  } else {
    headers['x-forwarded-proto'] = headers['x-forwarded-proto'] || 'https';
  }
  const upstream = http.request(
    { host: HOST, port, method: req.method, path: targetPath, headers },
    (up) => {
      res.writeHead(up.statusCode || 502, up.headers);
      up.pipe(res);
    }
  );
  upstream.on('error', (err) => {
    readyPorts.delete(port);
    if (!res.headersSent) {
      res.writeHead(502, { 'content-type': 'text/plain' });
    }
    res.end('Linky is starting up, please refresh in a few seconds.');
    console.error('[proxy]', targetPath, err.message);
  });
  req.pipe(upstream);
  req.resume();
}

async function main() {
  try {
    await backup();
  } catch (err) {
    console.error('[start] database backup failed:', err.message);
  }
  try {
    migrate();
  } catch (err) {
    console.error('[start] database migration failed:', err.message);
  }
  setInterval(() => {
    backup().catch((err) => console.error('[backup] failed:', err.message));
  }, 24 * 60 * 60 * 1000).unref();

  const [apiPort, webPort, marketingPort] = await Promise.all([
    freePort(),
    freePort(),
    freePort(),
  ]);
  const apiInternal = `http://${HOST}:${apiPort}`;
  const shared = { NODE_ENV: 'production', API_INTERNAL_URL: apiInternal };

  startChild('api', path.join(__dirname, 'api/index.js'), path.join(__dirname, 'api'), {
    ...shared,
    PORT: String(apiPort),
    HOST,
  });
  startChild(
    'editor',
    path.join(__dirname, 'web/apps/frontend/server.js'),
    path.join(__dirname, 'web/apps/frontend'),
    {
      ...shared,
      PORT: String(webPort),
      HOSTNAME: HOST,
      FRONTEND_INTERNAL_URL: `http://${HOST}:${webPort}`,
    }
  );
  startChild(
    'marketing',
    path.join(__dirname, 'web/apps/marketing/server.js'),
    path.join(__dirname, 'web/apps/marketing'),
    { ...shared, PORT: String(marketingPort), HOSTNAME: HOST }
  );

  http
    .createServer((req, res) => {
      const url = req.url || '/';
      const pathname = url.split('?')[0];
      if (pathname === '/_api' || pathname.startsWith('/_api/')) {
        return proxy(req, res, apiPort, url.slice(5) || '/');
      }
      if (pathname.startsWith('/api/auth/')) {
        return proxy(req, res, apiPort, url);
      }
      if (pathname === '/') {
        return proxy(req, res, marketingPort, '/i' + url.slice(1), { isNext: true });
      }
      if (pathname === '/sitemap.xml') {
        return proxy(req, res, marketingPort, '/i/sitemap.xml', { isNext: true });
      }
      if (pathname === '/i' || pathname.startsWith('/i/')) {
        return proxy(req, res, marketingPort, url, { isNext: true });
      }
      return proxy(req, res, webPort, url, { isNext: true });
    })
    .listen(PUBLIC_PORT, () => {
      console.log(`[start] Linky listening on ${PUBLIC_PORT}`);
    });
}

main();
