import { isValidTrackingId, normalizeTrackingId } from './index';
import { describe, expect, it } from 'vitest';

describe('normalizeTrackingId', () => {
  it('clears empty values', () => {
    expect(normalizeTrackingId('googleAnalyticsId', '  ')).toBeNull();
    expect(normalizeTrackingId('metaPixelId', undefined)).toBeNull();
  });

  it('trims and upper-cases valid IDs', () => {
    expect(normalizeTrackingId('googleAnalyticsId', ' g-abc123def4 ')).toBe(
      'G-ABC123DEF4'
    );
    expect(normalizeTrackingId('tiktokPixelId', 'cabc123def456ghi')).toBe(
      'CABC123DEF456GHI'
    );
    expect(normalizeTrackingId('metaPixelId', '123456789012345')).toBe(
      '123456789012345'
    );
  });

  it('rejects anything that could break out of a script', () => {
    expect(
      normalizeTrackingId('googleAnalyticsId', "G-1');alert(1);//")
    ).toBeUndefined();
    expect(normalizeTrackingId('metaPixelId', '123abc')).toBeUndefined();
    expect(
      normalizeTrackingId('tiktokPixelId', 'abc</script>')
    ).toBeUndefined();
  });
});

describe('isValidTrackingId', () => {
  it('accepts only normalized IDs', () => {
    expect(isValidTrackingId('googleAnalyticsId', 'G-ABC123')).toBe(true);
    expect(isValidTrackingId('googleAnalyticsId', 'g-abc123')).toBe(false);
    expect(isValidTrackingId('metaPixelId', null)).toBe(false);
  });
});
