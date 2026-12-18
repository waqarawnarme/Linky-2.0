'use strict';
/*
 * Some hosts (Hostinger's shared Node.js hosting among them) refuse TCP
 * connections to 127.0.0.1, so Linky's internal servers talk over Unix sockets.
 * Code keeps using http://127.0.0.1:<port>: LINKY_SOCKETS maps each internal
 * port to a socket path, and this file redirects listen() and connections to
 * that path. It is loaded into the entry process and every internal server.
 */
const fs = require('fs');
const net = require('net');
const http = require('http');

function socketMap() {
  try {
    return JSON.parse(process.env.LINKY_SOCKETS || '{}');
  } catch {
    return {};
  }
}

const LOCAL_HOSTS = new Set([
  undefined,
  null,
  '',
  '127.0.0.1',
  'localhost',
  '::1',
  '0.0.0.0',
  '::',
]);

function socketFor(port, host) {
  if (port === undefined || port === null || !LOCAL_HOSTS.has(host))
    return null;
  return socketMap()[String(port)] || null;
}

// listen(port[, host][, backlog][, cb]) or listen({ port, host }[, cb])
function patchListen(proto) {
  const original = proto.listen;
  if (original.__linkySockets) return;
  const patched = function (...args) {
    let port;
    let host;
    if (args[0] && typeof args[0] === 'object') {
      port = args[0].port;
      host = args[0].host;
    } else if (typeof args[0] === 'number' || /^\d+$/.test(String(args[0]))) {
      port = args[0];
      host = typeof args[1] === 'string' ? args[1] : undefined;
    }
    const path = socketFor(port, host);
    if (!path) return original.apply(this, args);
    const cb =
      typeof args[args.length - 1] === 'function'
        ? args[args.length - 1]
        : undefined;
    try {
      fs.unlinkSync(path);
    } catch {}
    // Unix socket connections have no remote address, and some code (for
    // instance Next.js setting x-forwarded-for) expects one.
    this.on('connection', (socket) => {
      if (socket.remoteAddress === undefined) {
        Object.defineProperty(socket, 'remoteAddress', { value: '127.0.0.1' });
      }
    });
    return original.call(this, { path }, cb);
  };
  patched.__linkySockets = true;
  proto.listen = patched;
}

function rewriteConnectArgs(args) {
  let opts;
  let rest;
  if (args[0] && typeof args[0] === 'object' && !Array.isArray(args[0])) {
    opts = args[0];
    rest = args.slice(1);
  } else if (typeof args[0] === 'number' || /^\d+$/.test(String(args[0]))) {
    opts = {
      port: args[0],
      host: typeof args[1] === 'string' ? args[1] : undefined,
    };
    rest = args.slice(typeof args[1] === 'string' ? 2 : 1);
  } else {
    return null;
  }
  if (opts.path) return null;
  const path = socketFor(opts.port, opts.host || opts.hostname);
  if (!path) return null;
  const next = { ...opts, path };
  delete next.port;
  delete next.host;
  delete next.hostname;
  delete next.localAddress;
  delete next.family;
  delete next.lookup;
  return [next, ...rest];
}

function patchConnect(obj, name) {
  const original = obj[name];
  if (!original || original.__linkySockets) return;
  const patched = function (...args) {
    const rewritten = rewriteConnectArgs(args);
    return original.apply(this, rewritten || args);
  };
  patched.__linkySockets = true;
  obj[name] = patched;
}

function install() {
  patchListen(net.Server.prototype);
  if (http.Server.prototype.listen !== net.Server.prototype.listen) {
    patchListen(http.Server.prototype);
  }
  patchConnect(net, 'connect');
  patchConnect(net, 'createConnection');
  patchConnect(http.Agent.prototype, 'createConnection');
}

install();
module.exports = { install, socketFor };
