import { trustedOrigins } from '@/lib/origins';
import prisma from '@/lib/prisma';
import { createContact } from '@/lib/resend';
import { createUserInitialFlags, handleUserCreated } from '@/lib/user-created';
import {
  sendMagicLinkEmail,
  sendOrganizationInvitationEmail,
  sendWelcomeEmail,
  sendWelcomeFollowUpEmail,
} from '@/modules/notifications/service';
import { sendNewUserSlackMessage } from '@/modules/slack/service';
import { PrismaClient } from '@trylinky/prisma';
import { betterAuth, BetterAuthPlugin } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { admin, magicLink, organization } from 'better-auth/plugins';

// Public URL that browsers use for auth routes. On a self-hosted install the
// frontend proxies /api/auth/* to this API, so this is the site's own origin.
const authBaseUrl = process.env.AUTH_BASE_URL || process.env.API_BASE_URL;

// Set COOKIE_DOMAIN (for example .example.com) only when the API and the
// frontend live on different subdomains. Leave it empty when the frontend
// proxies the API, so cookies stay first-party on the site's own domain.
const cookieDomain = process.env.COOKIE_DOMAIN;

const socialProviders: Record<string, any> = {};

if (process.env.AUTH_TWITTER_CLIENT_ID && process.env.AUTH_TWITTER_CLIENT_SECRET) {
  socialProviders.twitter = {
    clientId: process.env.AUTH_TWITTER_CLIENT_ID,
    clientSecret: process.env.AUTH_TWITTER_CLIENT_SECRET,
  };
}

if (process.env.AUTH_TIKTOK_CLIENT_KEY && process.env.AUTH_TIKTOK_CLIENT_SECRET) {
  socialProviders.tiktok = {
    clientKey: process.env.AUTH_TIKTOK_CLIENT_KEY,
    clientSecret: process.env.AUTH_TIKTOK_CLIENT_SECRET,
  };
}

export const auth = betterAuth({
  baseURL: authBaseUrl,
  secret: process.env.AUTH_SECRET || process.env.BETTER_AUTH_SECRET,
  rateLimit: {
    window: 10, // time window in seconds
    max: 100, // max requests in the window
  },
  trustedOrigins,
  database: prismaAdapter(prisma as PrismaClient, {
    provider: 'mysql',
  }),
  socialProviders,
  advanced: {
    database: {
      generateId: false, // Let the database generate UUIDs
    },
    crossSubDomainCookies: cookieDomain
      ? {
          enabled: true,
          domain: cookieDomain,
        }
      : {
          enabled: false,
        },
    defaultCookieAttributes: cookieDomain
      ? {
          secure: true,
          httpOnly: true,
          sameSite: 'none', // Allows CORS-based cookie sharing across subdomains
          partitioned: true,
        }
      : {
          secure: process.env.NODE_ENV === 'production',
          httpOnly: true,
          sameSite: 'lax',
        },
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // Cache duration in seconds
    },
  },
  emailAndPassword: {
    // Lets people sign up with an email and password, so the app works
    // without an email-sending service. Magic links still work when Resend
    // is configured.
    enabled: process.env.DISABLE_EMAIL_PASSWORD !== 'true',
    autoSignIn: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await handleUserCreated({ userId: user.id });
          await createUserInitialFlags(user.id);

          // Optional services: never let them block a sign-up.
          try {
            if (user.email) {
              await createContact(user.email);
              await sendWelcomeEmail(user.email);
              await sendWelcomeFollowUpEmail(user.email);
            }
            await sendNewUserSlackMessage(user);
          } catch (error) {
            console.error('Post sign-up notifications failed', error);
          }
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const organization = await getActiveOrganization(session.userId);

          return {
            data: {
              ...session,
              activeOrganizationId: organization?.id || null,
            },
          };
        },
      },
    },
  },
  plugins: [
    admin() as unknown as BetterAuthPlugin,
    organization({
      allowUserToCreateOrganization: false,
      sendInvitationEmail: async (data) => {
        const inviteLink = `${process.env.APP_FRONTEND_URL}/invite/${data.id}`;

        sendOrganizationInvitationEmail({
          email: data.email,
          invitedByUsername: data.inviter.user.name,
          invitedByEmail: data.inviter.user.email,
          teamName: data.organization.name,
          inviteLink,
        });
      },
    }),
    magicLink({
      sendMagicLink: async ({ email, token }) => {
        // There's a bug in better-auth where the invite link is not using
        // the API_BASE_URL, so we need to construct it manually

        const callbackUrl = new URL(
          '/edit',
          process.env.APP_FRONTEND_URL as string
        );

        const magicLinkUrl = new URL(
          `/api/auth/magic-link/verify?token=${token}&callbackURL=${callbackUrl.toString()}`,
          authBaseUrl as string
        );

        await sendMagicLinkEmail({ email, url: magicLinkUrl.toString() });
      },
    }),
  ],
});

const getActiveOrganization = async (userId: string) => {
  const organization = await prisma?.organization.findFirst({
    where: {
      members: { some: { userId } },
    },
  });

  return organization;
};
