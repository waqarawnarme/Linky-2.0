import { ContactCardBlockSchema, buildVCard } from './config';
import { describe, expect, it } from 'vitest';

describe('buildVCard', () => {
  it('builds a vCard with the filled-in fields', () => {
    const card = buildVCard({
      name: 'Jane Q Doe',
      jobTitle: 'Designer',
      organization: 'Acme, Inc.',
      email: 'jane@example.com',
      phone: '+1 555 0100',
      website: 'https://example.com',
      note: 'Line one\nLine two; more',
    });
    expect(card.split('\r\n')).toEqual([
      'BEGIN:VCARD',
      'VERSION:3.0',
      'FN:Jane Q Doe',
      'N:Doe;Jane Q;;;',
      'ORG:Acme\\, Inc.',
      'TITLE:Designer',
      'EMAIL;TYPE=INTERNET:jane@example.com',
      'TEL;TYPE=CELL:+1 555 0100',
      'URL:https://example.com',
      'NOTE:Line one\\nLine two\\; more',
      'END:VCARD',
      '',
    ]);
  });

  it('leaves out empty fields', () => {
    const card = buildVCard({ name: 'Prince' });
    expect(card).toContain('N:;Prince;;;');
    expect(card).not.toContain('EMAIL');
  });
});

describe('ContactCardBlockSchema', () => {
  it('rejects a bad email', async () => {
    await expect(
      ContactCardBlockSchema.isValid({ name: 'A', email: 'nope' })
    ).resolves.toBe(false);
  });
});
