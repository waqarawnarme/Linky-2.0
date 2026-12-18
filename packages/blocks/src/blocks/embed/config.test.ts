import { EmbedBlockSchema, getEmbedInfo } from './config';
import { describe, expect, it } from 'vitest';

describe('getEmbedInfo', () => {
  it('turns a TikTok video link into the embed player', () => {
    expect(
      getEmbedInfo('https://www.tiktok.com/@linky/video/7301234567890123456')
    ).toEqual({
      provider: 'tiktok',
      providerName: 'TikTok',
      src: 'https://www.tiktok.com/embed/v2/7301234567890123456',
    });
  });

  it('handles public and unlisted Vimeo links', () => {
    expect(getEmbedInfo('https://vimeo.com/76979871')?.src).toBe(
      'https://player.vimeo.com/video/76979871'
    );
    expect(getEmbedInfo('https://vimeo.com/76979871/abc123ef')?.src).toBe(
      'https://player.vimeo.com/video/76979871?h=abc123ef'
    );
  });

  it('wraps SoundCloud links in the widget player', () => {
    expect(getEmbedInfo('https://soundcloud.com/artist/track-1')?.src).toBe(
      'https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fartist%2Ftrack-1&visual=true&show_comments=false'
    );
  });

  it('keeps the track id on Apple Music links', () => {
    expect(
      getEmbedInfo('https://music.apple.com/us/album/song/1440818839?i=144081')
        ?.src
    ).toBe('https://embed.music.apple.com/us/album/song/1440818839?i=144081');
  });

  it('passes the parent host to Twitch', () => {
    expect(
      getEmbedInfo('https://www.twitch.tv/somechannel', 'me.com')?.src
    ).toBe(
      'https://player.twitch.tv/?channel=somechannel&parent=me.com&autoplay=false'
    );
    expect(getEmbedInfo('https://www.twitch.tv/videos/12345')?.src).toBe(
      'https://player.twitch.tv/?video=12345&parent=lin.ky&autoplay=false'
    );
  });

  it('supports Loom, Calendly and Cal.com', () => {
    expect(
      getEmbedInfo(
        'https://www.loom.com/share/0281766fa2d04bb788eaf19e65135184'
      )?.src
    ).toBe('https://www.loom.com/embed/0281766fa2d04bb788eaf19e65135184');
    expect(getEmbedInfo('https://calendly.com/jane/30min')?.provider).toBe(
      'calendly'
    );
    expect(getEmbedInfo('https://cal.com/jane/15min')?.src).toBe(
      'https://cal.com/jane/15min/embed'
    );
  });

  it('rejects other hosts, plain http and odd paths', () => {
    expect(getEmbedInfo('https://example.com/video/1')).toBeNull();
    expect(getEmbedInfo('http://vimeo.com/76979871')).toBeNull();
    expect(getEmbedInfo('https://evil-vimeo.com/76979871')).toBeNull();
    expect(getEmbedInfo('https://www.tiktok.com/@linky')).toBeNull();
    expect(getEmbedInfo('javascript:alert(1)')).toBeNull();
    expect(getEmbedInfo('not a url')).toBeNull();
  });
});

describe('EmbedBlockSchema', () => {
  it('accepts supported links and rejects the rest', async () => {
    await expect(
      EmbedBlockSchema.isValid({ url: 'https://vimeo.com/76979871' })
    ).resolves.toBe(true);
    await expect(
      EmbedBlockSchema.isValid({ url: 'https://example.com' })
    ).resolves.toBe(false);
  });
});
