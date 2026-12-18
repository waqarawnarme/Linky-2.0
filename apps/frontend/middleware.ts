import { MiddlewareConfig, NextRequest, NextResponse } from 'next/server';

export const runtime = 'experimental-edge';

export const config: MiddlewareConfig = {
  matcher: [
    /*
     * Match all paths except for:
     * 1. /api routes
     * 2. /_next (Next.js internals)
     * 3. /i (internal pages)
     * 4. /_static (inside /public)
     * 5. all root files inside /public (e.g. /favicon.ico)
     * 6. _vercel
     * 7. assets
     */
    '/((?!api/|_api/|_next/|i/|_static/|static/|_vercel|edit|invite|new|new-api|assets|[\\w-]+\\.\\w+).*)',
  ],
};

const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN;

export default async function middleware(req: NextRequest) {
  const url = req.nextUrl;

  // Get hostname and normalize for dev environment - using a regex for better performance
  // Behind the deploy proxy the public host arrives in x-forwarded-host.
  const rawHost =
    req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
  const hostname = rawHost
    .split(',')[0]
    .trim()
    .replace(/:\d+$/, '')
    .replace(new RegExp(`.dev.glow$`), `.${rootDomain}`);

  // Create base URL once
  const baseUrl = new URL('', req.url);

  // Handle root domain
  if (hostname === rootDomain) {
    return handleRootDomain(req, url.pathname, baseUrl, hostname);
  }

  // Handle unknown domains - reuse baseUrl
  baseUrl.pathname = `/${hostname}/unknown`;
  return NextResponse.rewrite(baseUrl);
}

async function handleRootDomain(
  req: NextRequest,
  path: string,
  baseUrl: URL,
  hostname: string
) {
  const searchParams = req.nextUrl.searchParams.toString();

  if (path === '/') {
    return NextResponse.next();
  }

  // Rewrite all other paths
  baseUrl.pathname = `/${hostname}${path}`;
  baseUrl.search = searchParams;
  return NextResponse.rewrite(baseUrl);
}
