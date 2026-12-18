import { lookup } from 'dns/promises';
import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import net from 'net';

/**
 * Link previews for the link-box block. The hosted Linky service used a
 * screenshot server (shots.lin.ky); a self-hosted install instead uses the
 * linked page's own preview image (og:image / twitter:image), and falls back
 * to a generated card with the site's name.
 */

const cache = new Map<string, { image: string | null; expires: number }>();
const CACHE_MS = 12 * 60 * 60 * 1000;
const MAX_HTML_BYTES = 512 * 1024;

function isPrivateAddress(address: string) {
  if (net.isIPv4(address)) {
    const [a, b] = address.split('.').map(Number);
    return (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    );
  }
  const lower = address.toLowerCase();
  return (
    lower === '::1' ||
    lower === '::' ||
    lower.startsWith('fc') ||
    lower.startsWith('fd') ||
    lower.startsWith('fe80') ||
    lower.startsWith('::ffff:')
  );
}

async function isSafeUrl(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  try {
    const results = await lookup(url.hostname, { all: true });
    if (!results.length || results.some((r) => isPrivateAddress(r.address))) {
      return null;
    }
  } catch {
    return null;
  }
  return url;
}

async function readLimited(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_HTML_BYTES) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    chunks.push(value);
    size += value.length;
  }
  reader.cancel().catch(() => {});
  return Buffer.concat(chunks).toString('utf8');
}

function findMetaImage(html: string, base: URL) {
  const tags = html.match(/<meta\s[^>]*>/gi) || [];
  const wanted = ['og:image', 'og:image:url', 'twitter:image', 'twitter:image:src'];
  for (const key of wanted) {
    for (const tag of tags) {
      const prop = tag.match(/(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1];
      if (prop?.toLowerCase() !== key) continue;
      const content = tag.match(/content\s*=\s*["']([^"']+)["']/i)?.[1];
      if (!content) continue;
      try {
        const resolved = new URL(content.replace(/&amp;/g, '&'), base);
        if (resolved.protocol === 'https:' || resolved.protocol === 'http:') {
          return resolved.toString();
        }
      } catch {
        // ignore bad URLs
      }
    }
  }
  return null;
}

async function previewImageFor(raw: string) {
  const cached = cache.get(raw);
  if (cached && cached.expires > Date.now()) return cached.image;

  let image: string | null = null;
  let current = await isSafeUrl(raw);

  try {
    // Follow up to 3 redirects, checking each hop.
    for (let hop = 0; current && hop < 4; hop++) {
      const response = await fetch(current, {
        redirect: 'manual',
        signal: AbortSignal.timeout(6000),
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; LinkyPreviewBot/1.0; +self-hosted)',
          Accept: 'text/html,application/xhtml+xml',
        },
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        current = location ? await isSafeUrl(new URL(location, current).toString()) : null;
        continue;
      }
      if (response.ok) {
        image = findMetaImage(await readLimited(response), current);
      }
      break;
    }
  } catch {
    image = null;
  }

  cache.set(raw, { image, expires: Date.now() + CACHE_MS });
  if (cache.size > 2000) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  return image;
}

function fallbackCard(raw: string) {
  let host = raw;
  try {
    host = new URL(raw).hostname.replace(/^www\./, '');
  } catch {
    // keep raw
  }
  const safe = host.replace(/[^a-zA-Z0-9.-]/g, '').slice(0, 40);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#a855f7"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/><text x="600" y="335" font-family="Arial,Helvetica,sans-serif" font-size="64" font-weight="700" fill="#ffffff" text-anchor="middle">${safe}</text></svg>`;
}

export default async function linkPreviewRoutes(fastify: FastifyInstance) {
  fastify.get(
    '/',
    async (
      request: FastifyRequest<{ Querystring: { url?: string } }>,
      reply: FastifyReply
    ) => {
      const raw = (request.query.url || '').slice(0, 2048);
      const image = raw ? await previewImageFor(raw) : null;

      reply.header('Cache-Control', 'public, max-age=43200');

      if (image) {
        return reply.redirect(image, 302);
      }

      reply.header('Content-Type', 'image/svg+xml');
      return reply.send(fallbackCard(raw));
    }
  );
}
