import { FaqBlockSchema, faqBlockDefaults } from './config';
import { describe, expect, it } from 'vitest';

describe('FaqBlockSchema', () => {
  it('accepts the defaults', async () => {
    await expect(FaqBlockSchema.isValid(faqBlockDefaults)).resolves.toBe(true);
  });

  it('needs an answer for every question', async () => {
    await expect(
      FaqBlockSchema.isValid({
        title: 'Q',
        items: [{ question: 'Why?', answer: '' }],
      })
    ).resolves.toBe(false);
  });
});
