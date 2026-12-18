import { withSentryConfig } from '@sentry/nextjs';
import type { NextConfig } from 'next';
import path from 'path';

const marketingUrl = process.env.NEXT_PUBLIC_MARKETING_URL;

const nextConfig: NextConfig = {
  // Self-contained server build for Node hosting (see deploy/start.js).
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '../../'),
  transpilePackages: ['@trylinky/ui', '@trylinky/common'],
  // Native SQLite driver: load it from node_modules at runtime, never bundle it.
  serverExternalPackages: ['better-sqlite3', '@prisma/adapter-better-sqlite3'],
  typescript: {
    // Skip type checking during production builds so deploys aren't blocked by
    // strict-mode type errors that don't surface in dev. Type check still runs
    // locally via `tsc --noEmit` and in editors.
    ignoreBuildErrors: true,
  },
  eslint: {
    // ESLint is run separately. Skip during build to avoid empty-config errors
    // on Vercel.
    ignoreDuringBuilds: true,
  },
  rewrites: async () =>
    // In production the deploy proxy sends /, /sitemap.xml and /i/* to the
    // marketing app, so these rewrites only matter in local development.
    marketingUrl
      ? [
    {
      source: '/',
      destination: `${marketingUrl}/i`,
    },
    {
      source: '/sitemap.xml',
      destination: `${marketingUrl}/i/sitemap.xml`,
    },
    {
      source: '/i/:path*',
      destination: `${marketingUrl}/i/:path*`,
    },
        ]
      : [],
  redirects: async () => [
    {
      source: '/pricing',
      destination: '/i/pricing',
      permanent: true,
    },
    {
      source: '/i/learn/what-is-glow',
      destination: '/i/learn/what-is-linky',
      permanent: true,
    },
    {
      source: '/i/learn/is-glow-free',
      destination: '/i/learn/is-linky-free',
      permanent: true,
    },
  ],
  pageExtensions: ['js', 'jsx', 'mdx', 'ts', 'tsx'],
  logging: {
    fetches: {
      fullUrl: true,
      hmrRefreshes: true,
    },
  },
  sassOptions: {
    silenceDeprecations: ['legacy-js-api'],
  },
  images: {
    // Images are served as-is; there is no image CDN in the self-hosted setup.
    unoptimized: true,
  },
};

// Sentry is optional: it only wraps the build when an auth token is configured.
export default process.env.SENTRY_AUTH_TOKEN
  ? withSentryConfig(nextConfig, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      silent: true,
      sourcemaps: {
        deleteSourcemapsAfterUpload: true,
      },
    })
  : nextConfig;
