import { build } from 'esbuild';

// Environment variables are read at runtime (set them on the host), so no
// values are baked into the bundle. Native modules stay external and are
// installed next to the bundle.
await build({
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  outdir: 'dist',
  write: true,
  entryPoints: [`./src/index.ts`],
  inject: ['./cjs-shim.ts'],
  sourcemap: false,
  external: ['sharp', 'better-sqlite3'],
  logLevel: 'warning',
});
