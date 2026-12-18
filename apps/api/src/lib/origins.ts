const fromEnv = (process.env.TRUSTED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const appUrls = [
  process.env.APP_FRONTEND_URL,
  process.env.NEXT_PUBLIC_MARKETING_URL,
]
  .filter(Boolean)
  .map((url) => new URL(url as string).origin);

export const trustedOrigins = Array.from(
  new Set(
    process.env.NODE_ENV === 'production'
      ? [...appUrls, ...fromEnv]
      : [
          'http://localhost:3000',
          'http://localhost:3001',
          'http://localhost:3002',
          'http://localhost:3004',
          ...appUrls,
          ...fromEnv,
        ]
  )
);
