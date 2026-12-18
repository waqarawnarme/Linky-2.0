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
const { pathToFileURL } = require('url');

// Shared hosting caps how many processes and threads one account may run.
// Keep every Node process small: two worker threads for file and crypto work.
process.env.UV_THREADPOOL_SIZE ||= '2';
process.env.VIPS_CONCURRENCY ||= '1';
// We supervise our own children (see child-guard.js).
process.env.LSNODE_KEEP_CHILDREN ||= '1';

// On LiteSpeed (Hostinger) the loader replaces http.Server#listen so the first
// server listens on the web server's socket. Our internal servers must listen
// on their own ports, so restore the real listen and keep LiteSpeed's for the
// public proxy only.
const hostListen = http.Server.prototype.listen;
const realListen = http.Server.prototype.realListen;
if (realListen) http.Server.prototype.listen = realListen;
// Internal servers talk over Unix sockets (see local-sockets.js).
require('./local-sockets');

// Data lives outside the deployed folder, so redeploys never touch it:
// linky.db (SQLite), backups/, uploads/ and an optional secrets.env with
// KEY=value lines (AUTH_SECRET, ENCRYPTION_KEY, INTERNAL_API_KEY, ...).
// Variables set on the host win over the file.
const DATA_DIR =
  process.env.LINKY_DATA_DIR || path.join(os.homedir(), 'linky-data');
function loadServerEnv() {
  const file =
    process.env.LINKY_SECRETS_FILE || path.join(DATA_DIR, 'secrets.env');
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

const children = new Map();
let shuttingDown = false;

// Next.js servers run as child processes. They get no stdin (on LiteSpeed fd 0
// is the web server's socket), a small V8 thread pool, and a guard that ends
// them if this process goes away.
function startChild(name, script, cwd, env, port) {
  const run = () => {
    const child = fork(script, [], {
      cwd,
      env: { ...process.env, ...env },
      execArgv: [
        '--v8-pool-size=1',
        '--require',
        path.join(__dirname, 'child-guard.js'),
        '--require',
        path.join(__dirname, 'local-sockets.js'),
      ],
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
    });
    const entry = { child, port, failures: 0 };
    children.set(name, entry);
    child.on('exit', (code, signal) => {
      readyPorts.delete(port);
      if (children.get(name) === entry) children.delete(name);
      if (shuttingDown) return;
      console.error(
        `[start] ${name} exited (${code ?? signal}); restarting in 2s`
      );
      setTimeout(run, 2000);
    });
  };
  run();
}

// Restart a child whose port stops answering.
function watchChildren() {
  const timer = setInterval(async () => {
    for (const [name, entry] of children) {
      if (await canConnect(entry.port)) {
        entry.failures = 0;
        continue;
      }
      entry.failures += 1;
      if (entry.failures >= 2) {
        console.error(
          `[start] ${name} stopped answering on ${entry.port}; restarting`
        );
        entry.failures = 0;
        entry.child.kill('SIGKILL');
      }
    }
  }, 15000);
  timer.unref();
}

function shutdown() {
  shuttingDown = true;
  for (const { child } of children.values()) child.kill('SIGTERM');
  setTimeout(() => process.exit(0), 1500).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
process.on('exit', () => {
  for (const { child } of children.values()) {
    try {
      child.kill('SIGKILL');
    } catch {}
  }
});

// The API runs inside this process. It reads PORT and HOST when it loads.
async function startApi(port) {
  const publicPort = process.env.PORT;
  process.env.PORT = String(port);
  process.env.HOST = HOST;
  try {
    await import(pathToFileURL(path.join(__dirname, 'api/index.js')).href);
  } finally {
    if (publicPort === undefined) delete process.env.PORT;
    else process.env.PORT = publicPort;
  }
}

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
    s.setTimeout(3000, () => {
      s.destroy();
      resolve(false);
    });
    s.on('error', () => resolve(false));
  });
}
async function waitForPort(port, timeoutMs = 45000) {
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

function forward(req, res, port, targetPath, opts = {}, attempt = 0) {
  const { isNext = false } = opts;
  const headers = { ...req.headers };
  headers['x-forwarded-host'] = headers['x-forwarded-host'] || req.headers.host;
  headers['x-forwarded-for'] =
    headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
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
    // A request without a body can be sent again safely, for instance when an
    // internal server was just restarted.
    const retryable = req.method === 'GET' || req.method === 'HEAD';
    if (retryable && !res.headersSent && attempt < 3) {
      waitForPort(port).then(() =>
        forward(req, res, port, targetPath, opts, attempt + 1)
      );
      return;
    }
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
  setInterval(
    () => {
      backup().catch((err) => console.error('[backup] failed:', err.message));
    },
    24 * 60 * 60 * 1000
  ).unref();

  const [apiPort, webPort, marketingPort] = await Promise.all([
    freePort(),
    freePort(),
    freePort(),
  ]);
  // Each running copy gets its own socket files, named by process id.
  const socketDir = path.join(DATA_DIR, 'run');
  fs.mkdirSync(socketDir, { recursive: true });
  for (const f of fs.readdirSync(socketDir)) {
    const pid = Number(f.split('-')[0]);
    let alive = false;
    try {
      process.kill(pid, 0);
      alive = true;
    } catch {}
    if (!alive) fs.rmSync(path.join(socketDir, f), { force: true });
  }
  const sockets = {
    [apiPort]: path.join(socketDir, `${process.pid}-api.sock`),
    [webPort]: path.join(socketDir, `${process.pid}-editor.sock`),
    [marketingPort]: path.join(socketDir, `${process.pid}-marketing.sock`),
  };
  process.env.LINKY_SOCKETS = JSON.stringify(sockets);
  process.on('exit', () => {
    for (const f of Object.values(sockets)) fs.rmSync(f, { force: true });
  });

  const apiInternal = `http://${HOST}:${apiPort}`;
  process.env.NODE_ENV = 'production';
  process.env.API_INTERNAL_URL = apiInternal;

  startChild(
    'editor',
    path.join(__dirname, 'web/apps/frontend/server.js'),
    path.join(__dirname, 'web/apps/frontend'),
    {
      PORT: String(webPort),
      HOSTNAME: HOST,
      FRONTEND_INTERNAL_URL: `http://${HOST}:${webPort}`,
    },
    webPort
  );
  startChild(
    'marketing',
    path.join(__dirname, 'web/apps/marketing/server.js'),
    path.join(__dirname, 'web/apps/marketing'),
    { PORT: String(marketingPort), HOSTNAME: HOST },
    marketingPort
  );
  watchChildren();
  startApi(apiPort).catch((err) => {
    console.error('[start] API failed to start:', err);
    process.exit(1);
  });

  const publicServer = http.createServer((req, res) => {
    const url = req.url || '/';
    const pathname = url.split('?')[0];
    if (pathname === '/_api' || pathname.startsWith('/_api/')) {
      return proxy(req, res, apiPort, url.slice(5) || '/');
    }
    if (pathname.startsWith('/api/auth/')) {
      return proxy(req, res, apiPort, url);
    }
    if (pathname === '/') {
      return proxy(req, res, marketingPort, '/i' + url.slice(1), {
        isNext: true,
      });
    }
    if (pathname === '/sitemap.xml') {
      return proxy(req, res, marketingPort, '/i/sitemap.xml', { isNext: true });
    }
    if (pathname === '/i' || pathname.startsWith('/i/')) {
      return proxy(req, res, marketingPort, url, { isNext: true });
    }
    return proxy(req, res, webPort, url, { isNext: true });
  });
  hostListen.call(publicServer, PUBLIC_PORT, () => {
    console.log(`[start] Linky listening on ${PUBLIC_PORT}`);
  });
}

main();
