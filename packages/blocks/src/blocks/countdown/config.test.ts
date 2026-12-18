import { CountdownBlockSchema, getCountdownParts } from './config';
import { describe, expect, it } from 'vitest';

describe('getCountdownParts', () => {
  it('splits the remaining time', () => {
    const now = Date.parse('2027-01-01T00:00:00.000Z');
    expect(getCountdownParts('2027-01-02T01:02:03.000Z', now)).toEqual({
      days: 1,
      hours: 1,
      minutes: 2,
      seconds: 3,
      ended: false,
    });
  });

  it('reports ended for past or invalid dates', () => {
    const now = Date.parse('2027-01-01T00:00:00.000Z');
    expect(getCountdownParts('2026-12-31T00:00:00.000Z', now).ended).toBe(true);
    expect(getCountdownParts('nope', now).ended).toBe(true);
  });
});

describe('CountdownBlockSchema', () => {
  it('requires a parseable date', async () => {
    await expect(
      CountdownBlockSchema.isValid({
        title: 'Launch',
        targetDate: '2027-01-01T00:00:00.000Z',
        endedMessage: 'Live',
      })
    ).resolves.toBe(true);
    await expect(
      CountdownBlockSchema.isValid({ title: 'x', targetDate: 'soon' })
    ).resolves.toBe(false);
  });
});
