'use client';

import { BlockProps } from '../ui';
import { CoreBlock } from '@/components/CoreBlock';
import { FaqBlockConfig } from '@trylinky/blocks';
import { internalApiFetcher } from '@trylinky/common';
import { ChevronDown } from 'lucide-react';
import { FunctionComponent } from 'react';
import useSWR from 'swr';

export const Faq: FunctionComponent<BlockProps> = (props) => {
  const { data } = useSWR<{ blockData: FaqBlockConfig }>(
    `/blocks/${props.blockId}`,
    internalApiFetcher
  );

  const { blockData } = data || {};

  if (!blockData) return null;

  return (
    <CoreBlock {...props} className="flex flex-col gap-2 overflow-y-auto">
      {blockData.title && (
        <h2 className="text-lg font-bold text-sys-title-primary mb-1">
          {blockData.title}
        </h2>
      )}
      {blockData.items.map((item, index) => (
        <details
          key={index}
          className="group border-b border-sys-bg-border last:border-b-0 pb-2"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-1 text-sm font-semibold text-sys-title-primary [&::-webkit-details-marker]:hidden">
            {item.question}
            <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <p className="pt-1 text-sm text-sys-label-secondary whitespace-pre-line">
            {item.answer}
          </p>
        </details>
      ))}
    </CoreBlock>
  );
};
