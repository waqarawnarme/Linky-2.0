import createMDX from '@next/mdx';
import { NextConfig } from 'next';
import path from 'path';
import remarkGfm from 'remark-gfm';

const withMDX = createMDX({
  options: {
    remarkPlugins: [remarkGfm],
  },
});

const nextConfig: NextConfig = {
  // Marketing pages live under /i; the editor app (or deploy proxy) sends
  // /, /sitemap.xml and /i/* here.
  basePath: '/i',
  experimental: {
    manualClientBasePath: true,
  },
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '../../'),
  // Skip ESLint/TS checks during build - flat-config parser bug + missing types
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },

  // Workspace packages need transpiling for Next.js
  transpilePackages: ['@trylinky/ui', '@trylinky/common'],
  pageExtensions: ['js', 'jsx', 'mdx', 'ts', 'tsx'],
  sassOptions: {
    silenceDeprecations: ['legacy-js-api'],
  },

  images: {
    unoptimized: true,
  },
};

export default withMDX(nextConfig);
