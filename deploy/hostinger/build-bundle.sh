#!/usr/bin/env bash
# Builds the self-contained Linky bundle that runs as one Node.js app on Hostinger.
# Usage: APP_DOMAIN=linky.example.com deploy/hostinger/build-bundle.sh [output-dir]
# The domain is baked into the editor and landing site, so rebuild when it changes.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="${1:-$ROOT/deploy/out}"
: "${APP_DOMAIN:?Set APP_DOMAIN, for example linky.example.com}"

export NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
export NEXT_PUBLIC_ROOT_DOMAIN="$APP_DOMAIN"
export NEXT_PUBLIC_APP_URL="https://$APP_DOMAIN"
export NEXT_PUBLIC_API_URL="https://$APP_DOMAIN/_api"

cd "$ROOT"
pnpm install --frozen-lockfile=false
pnpm --filter @trylinky/prisma exec prisma generate
(cd apps/api && node build.js && rm -f dist/*.map)
(cd apps/frontend && npx next build)
(cd apps/marketing && npx next build)

rm -rf "$OUT"; mkdir -p "$OUT/web" "$OUT/api" "$OUT/migrations"
for app in frontend marketing; do
  cp -RL "apps/$app/.next/standalone/." "$OUT/web/"
  mkdir -p "$OUT/web/apps/$app/.next"
  cp -R "apps/$app/.next/static" "$OUT/web/apps/$app/.next/static"
  [ -d "apps/$app/public" ] && cp -R "apps/$app/public" "$OUT/web/apps/$app/public"
done
# Runtime packages are installed by npm on the server from package.json.
rm -rf "$OUT/web/node_modules" "$OUT/web/apps/frontend/node_modules" "$OUT/web/apps/marketing/node_modules"
find "$OUT/web" -name '*.map' -delete
cp apps/api/dist/index.js "$OUT/api/index.js"
echo '{"type":"module"}' > "$OUT/api/package.json"
cp -R packages/prisma/prisma/migrations/. "$OUT/migrations/"
rm -f "$OUT/migrations/migration_lock.toml"
cp deploy/hostinger/start.js deploy/hostinger/child-guard.js deploy/hostinger/local-sockets.js deploy/hostinger/migrate.js deploy/hostinger/package.json "$OUT/"
(cd "$OUT" && npm install --package-lock-only --no-audit --no-fund)
echo "Bundle ready in $OUT"
