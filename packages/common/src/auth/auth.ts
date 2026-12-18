import {
  magicLinkClient,
  organizationClient,
} from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

// In the browser, auth calls go to the public API URL (proxied by the
// frontend). On the server, API_INTERNAL_URL lets the app reach the API
// directly instead of going out through its own public domain.
const baseURL =
  typeof window === 'undefined'
    ? process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL
    : // Same-origin in the browser: the site proxies /api/auth/* to the API,
      // so session cookies stay first-party.
      process.env.NEXT_PUBLIC_AUTH_URL || window.location.origin;

export const auth = createAuthClient({
  baseURL,
  plugins: [organizationClient(), magicLinkClient()],
});
