import { TipJarBlockSchema, tipJarBlockDefaults } from './config';
import { describe, expect, it } from 'vitest';

describe('TipJarBlockSchema', () => {
  it('accepts the defaults', async () => {
    await expect(TipJarBlockSchema.isValid(tipJarBlockDefaults)).resolves.toBe(
      true
    );
  });

  it('only allows https links', async () => {
    await expect(
      TipJarBlockSchema.isValid({
        ...tipJarBlockDefaults,
        links: [
          { platform: 'kofi', label: 'Ko-fi', url: 'http://ko-fi.com/a' },
        ],
      })
    ).resolves.toBe(false);
  });

  it('needs at least one button', async () => {
    await expect(
      TipJarBlockSchema.isValid({ ...tipJarBlockDefaults, links: [] })
    ).resolves.toBe(false);
  });
});
