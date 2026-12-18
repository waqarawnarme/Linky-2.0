import { HSLColor } from '@/lib/theme';
import {
  GOOGLE_ANALYTICS_ID_REGEX,
  META_PIXEL_ID_REGEX,
  TIKTOK_PIXEL_ID_REGEX,
} from '@trylinky/common/tracking';
import { z } from 'zod';

export const designPageSettingsSchema = z.object({
  themeId: z.string({
    required_error: 'Please select a theme',
  }),
  backgroundImage: z.string().optional(),
});

const trackingIdField = (regex: RegExp, message: string) =>
  z
    .string()
    .transform((value) => value.trim())
    .refine(
      (value) =>
        value === '' || regex.test(value) || regex.test(value.toUpperCase()),
      { message }
    );

export const generalPageSettingsSchema = z.object({
  pageSlug: z.string({ required_error: 'Please provide a page slug' }),
  metaTitle: z.string({ required_error: 'Please provide a page title' }),
  published: z.boolean(),
  metaDescription: z
    .string()
    .max(300, 'Keep the description under 300 characters'),
  googleAnalyticsId: trackingIdField(
    GOOGLE_ANALYTICS_ID_REGEX,
    'Use the measurement ID that starts with G-'
  ),
  metaPixelId: trackingIdField(
    META_PIXEL_ID_REGEX,
    'A Meta Pixel ID is a number, usually 15 or 16 digits'
  ),
  tiktokPixelId: trackingIdField(
    TIKTOK_PIXEL_ID_REGEX,
    'A TikTok Pixel ID is letters and numbers only'
  ),
  contentWarning: z.boolean(),
});

export type ThemeData = {
  themeName: string;
  colorBgBase: HSLColor;
  colorBgPrimary: HSLColor;
  colorBgSecondary: HSLColor;
  colorLabelPrimary: HSLColor;
  colorLabelSecondary: HSLColor;
  colorLabelTertiary: HSLColor;
  colorBorderPrimary: HSLColor;
  colorTitlePrimary: HSLColor;
  colorTitleSecondary: HSLColor;
  font?: string;
  backgroundImage?: string;
};
