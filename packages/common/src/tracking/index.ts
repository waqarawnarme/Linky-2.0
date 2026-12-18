/**
 * Ad and analytics IDs a page owner can attach to their public page.
 *
 * The IDs end up inside a <script> on the public page, so they are checked
 * against each vendor's ID format on the server (before saving) and again in
 * the frontend (before rendering). Only the bare ID is ever stored; the script
 * around it is ours.
 */

/** Google Analytics 4 measurement ID, e.g. G-ABC123DEF4 */
export const GOOGLE_ANALYTICS_ID_REGEX = /^G-[A-Z0-9]{4,16}$/;

/** Meta (Facebook) Pixel ID: digits only. */
export const META_PIXEL_ID_REGEX = /^\d{5,20}$/;

/** TikTok Pixel ID: upper-case letters and digits. */
export const TIKTOK_PIXEL_ID_REGEX = /^[A-Z0-9]{10,30}$/;

export type TrackingIdField =
  | 'googleAnalyticsId'
  | 'metaPixelId'
  | 'tiktokPixelId';

const patterns: Record<TrackingIdField, RegExp> = {
  googleAnalyticsId: GOOGLE_ANALYTICS_ID_REGEX,
  metaPixelId: META_PIXEL_ID_REGEX,
  tiktokPixelId: TIKTOK_PIXEL_ID_REGEX,
};

export const trackingIdLabels: Record<TrackingIdField, string> = {
  googleAnalyticsId: 'Google Analytics measurement ID',
  metaPixelId: 'Meta Pixel ID',
  tiktokPixelId: 'TikTok Pixel ID',
};

/**
 * Trims and upper-cases what the owner typed. Returns null for an empty value
 * (which clears the setting) and undefined when the value is not a valid ID.
 */
export function normalizeTrackingId(
  field: TrackingIdField,
  value: string | null | undefined
): string | null | undefined {
  const trimmed = (value ?? '').trim();
  if (trimmed === '') return null;
  const normalized = field === 'metaPixelId' ? trimmed : trimmed.toUpperCase();
  return patterns[field].test(normalized) ? normalized : undefined;
}

/** True only for a value that is already a valid, normalized ID. */
export function isValidTrackingId(
  field: TrackingIdField,
  value: unknown
): value is string {
  return typeof value === 'string' && patterns[field].test(value);
}
