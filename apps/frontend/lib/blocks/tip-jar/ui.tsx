'use client';

import { BlockProps } from '../ui';
import { CoreBlock } from '@/components/CoreBlock';
import { TipJarBlockConfig } from '@trylinky/blocks';
import { internalApiFetcher } from '@trylinky/common';
import { HeartIcon } from 'lucide-react';
import { FunctionComponent } from 'react';
import useSWR from 'swr';

export const TipJar: FunctionComponent<BlockProps> = (props) => {
  const { data } = useSWR<{ blockData: TipJarBlockConfig }>(
    `/blocks/${props.blockId}`,
    internalApiFetcher
  );

  const { blockData } = data || {};

  if (!blockData) return null;

  return (
    <CoreBlock {...props} className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <HeartIcon className="w-5 h-5 text-sys-title-secondary shrink-0" />
        {blockData.title && (
          <h2 className="text-lg font-bold text-sys-title-primary">
            {blockData.title}
          </h2>
        )}
      </div>
      {blockData.description && (
        <p className="text-sm text-sys-label-secondary whitespace-pre-line">
          {blockData.description}
        </p>
      )}
      <div className="flex flex-wrap gap-2 mt-auto">
        {blockData.links.map((link, index) => (
          <a
            key={`${link.url}-${index}`}
            href={props.isEditable ? undefined : link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center rounded-full border border-sys-bg-border px-4 py-2 text-sm font-semibold text-sys-title-primary hover:opacity-80 transition-opacity"
          >
            {link.label}
          </a>
        ))}
      </div>
    </CoreBlock>
  );
};
