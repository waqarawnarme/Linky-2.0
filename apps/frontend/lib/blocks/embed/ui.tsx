'use client';

import { BlockProps } from '../ui';
import { CoreBlock } from '@/components/CoreBlock';
import { EmbedBlockConfig, getEmbedInfo } from '@trylinky/blocks';
import { internalApiFetcher } from '@trylinky/common';
import { FunctionComponent, useEffect, useState } from 'react';
import useSWR from 'swr';

export const Embed: FunctionComponent<BlockProps> = (props) => {
  const { data } = useSWR<{ blockData: EmbedBlockConfig }>(
    `/blocks/${props.blockId}`,
    internalApiFetcher
  );

  // Twitch and Calendly need the host the page is served from. It is only
  // known in the browser, so the player waits for it to avoid rendering a
  // different iframe on the server and the client.
  const [host, setHost] = useState<string | null>(null);
  useEffect(() => {
    setHost(window.location.hostname);
  }, []);

  const { blockData } = data || {};

  if (!blockData) return null;

  const info = blockData.url ? getEmbedInfo(blockData.url, host ?? '') : null;

  return (
    <CoreBlock {...props} className="flex flex-col" isFrameless>
      {info && host ? (
        <iframe
          src={info.src}
          title={`${info.providerName} player`}
          className="w-full h-full rounded-3xl bg-sys-bg-primary"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <div className="flex items-center justify-center h-full rounded-3xl bg-sys-bg-primary border-sys-bg-border border p-6">
          <span className="text-sm text-sys-label-secondary text-center">
            {info || !blockData.url
              ? props.isEditable
                ? 'Edit this block to embed a video, song or booking page.'
                : ''
              : 'This link can no longer be embedded.'}
          </span>
        </div>
      )}
    </CoreBlock>
  );
};
