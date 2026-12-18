/**
 * This provides a way to toggle features on and off.
 * Each optional service is only switched on when its key is set, so a
 * self-hosted install runs without Slack, PostHog or Resend accounts.
 */
export const config = {
  slack: {
    enabled: !!process.env.SLACK_TOKEN,
  },
  posthog: {
    enabled: !!process.env.POSTHOG_API_KEY,
  },
  resend: {
    enabled: !!process.env.RESEND_API_KEY,
  },
};
