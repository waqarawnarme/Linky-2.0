import * as Yup from 'yup';

/**
 * Providers the embed block knows how to turn into an iframe. Only these hosts
 * are ever framed, so a page owner cannot use the block to frame an arbitrary
 * site on their public page.
 */
export type EmbedProvider =
  | 'tiktok'
  | 'vimeo'
  | 'soundcloud'
  | 'apple-music'
  | 'twitch'
  | 'loom'
  | 'calendly'
  | 'cal-com';

export interface EmbedBlockConfig {
  url: string;
}

export interface EmbedInfo {
  provider: EmbedProvider;
  providerName: string;
  src: string;
}

export const embedProviderNames: Record<EmbedProvider, string> = {
  tiktok: 'TikTok',
  vimeo: 'Vimeo',
  soundcloud: 'SoundCloud',
  'apple-music': 'Apple Music',
  twitch: 'Twitch',
  loom: 'Loom',
  calendly: 'Calendly',
  'cal-com': 'Cal.com',
};

export const embedBlockDefaults: EmbedBlockConfig = {
  url: '',
};

function parseHttpsUrl(value: string): URL | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:') return null;
    return url;
  } catch {
    return null;
  }
}

function hostIs(url: URL, ...hosts: string[]) {
  const host = url.hostname.toLowerCase();
  return hosts.some((h) => host === h || host === `www.${h}`);
}

function pathSegments(url: URL) {
  return url.pathname.split('/').filter(Boolean);
}

const SAFE_SEGMENT = /^[A-Za-z0-9._~@-]+$/;

/**
 * Turns a share link from one of the supported providers into the URL of its
 * official embed player. Returns null for anything else, which the block
 * treats as "not supported" rather than framing the raw link.
 *
 * `parentHost` is the hostname the page is served from; Twitch refuses to
 * play unless it is passed as `parent`.
 */
export function getEmbedInfo(
  value: string,
  parentHost = 'lin.ky'
): EmbedInfo | null {
  const url = parseHttpsUrl(value);
  if (!url) return null;
  const segments = pathSegments(url);
  if (!segments.every((s) => SAFE_SEGMENT.test(s))) return null;

  const info = (provider: EmbedProvider, src: string): EmbedInfo => ({
    provider,
    providerName: embedProviderNames[provider],
    src,
  });

  // https://www.tiktok.com/@user/video/7300000000000000000
  if (hostIs(url, 'tiktok.com')) {
    const videoIndex = segments.indexOf('video');
    const id = videoIndex >= 0 ? segments[videoIndex + 1] : undefined;
    if (id && /^\d+$/.test(id)) {
      return info('tiktok', `https://www.tiktok.com/embed/v2/${id}`);
    }
    return null;
  }

  // https://vimeo.com/123456789 or https://vimeo.com/123456789/abcdef (unlisted)
  if (hostIs(url, 'vimeo.com', 'player.vimeo.com')) {
    const idIndex = segments.findIndex((s) => /^\d+$/.test(s));
    if (idIndex < 0) return null;
    const id = segments[idIndex];
    const hash = segments[idIndex + 1];
    const query = hash && /^[a-f0-9]+$/i.test(hash) ? `?h=${hash}` : '';
    return info('vimeo', `https://player.vimeo.com/video/${id}${query}`);
  }

  // https://soundcloud.com/artist/track-or-set
  if (hostIs(url, 'soundcloud.com', 'm.soundcloud.com')) {
    if (segments.length < 1) return null;
    const canonical = `https://soundcloud.com/${segments.join('/')}`;
    return info(
      'soundcloud',
      `https://w.soundcloud.com/player/?url=${encodeURIComponent(
        canonical
      )}&visual=true&show_comments=false`
    );
  }

  // https://music.apple.com/us/album/name/123?i=456
  if (hostIs(url, 'music.apple.com', 'embed.music.apple.com')) {
    if (segments.length < 2) return null;
    const i = url.searchParams.get('i');
    const query = i && /^\d+$/.test(i) ? `?i=${i}` : '';
    return info(
      'apple-music',
      `https://embed.music.apple.com/${segments.join('/')}${query}`
    );
  }

  // https://www.twitch.tv/channel or https://www.twitch.tv/videos/123
  if (hostIs(url, 'twitch.tv', 'm.twitch.tv')) {
    const parent = encodeURIComponent(parentHost);
    if (segments[0] === 'videos' && /^\d+$/.test(segments[1] ?? '')) {
      return info(
        'twitch',
        `https://player.twitch.tv/?video=${segments[1]}&parent=${parent}&autoplay=false`
      );
    }
    if (segments.length === 1 && /^[A-Za-z0-9_]{3,25}$/.test(segments[0])) {
      return info(
        'twitch',
        `https://player.twitch.tv/?channel=${segments[0]}&parent=${parent}&autoplay=false`
      );
    }
    return null;
  }

  // https://www.loom.com/share/<id>
  if (hostIs(url, 'loom.com')) {
    const id = segments[1];
    if (
      (segments[0] === 'share' || segments[0] === 'embed') &&
      id &&
      /^[a-f0-9]{16,64}$/i.test(id)
    ) {
      return info('loom', `https://www.loom.com/embed/${id}`);
    }
    return null;
  }

  // https://calendly.com/user or https://calendly.com/user/event
  if (hostIs(url, 'calendly.com')) {
    if (segments.length < 1) return null;
    const embedDomain = encodeURIComponent(parentHost);
    return info(
      'calendly',
      `https://calendly.com/${segments.join(
        '/'
      )}?embed_domain=${embedDomain}&embed_type=Inline&hide_gdpr_banner=1`
    );
  }

  // https://cal.com/user or https://cal.com/user/event
  if (hostIs(url, 'cal.com')) {
    const path = segments.at(-1) === 'embed' ? segments.slice(0, -1) : segments;
    if (path.length < 1) return null;
    return info('cal-com', `https://cal.com/${path.join('/')}/embed`);
  }

  return null;
}

export const EmbedBlockSchema = Yup.object().shape({
  url: Yup.string()
    .required('Please paste a link')
    .test(
      'supported-embed',
      'That link is not from a supported service yet',
      (value) => (value ? getEmbedInfo(value) !== null : false)
    ),
});
