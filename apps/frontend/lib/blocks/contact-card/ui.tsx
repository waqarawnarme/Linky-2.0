'use client';

import { BlockProps } from '../ui';
import { CoreBlock } from '@/components/CoreBlock';
import { ContactCardBlockConfig, buildVCard } from '@trylinky/blocks';
import { internalApiFetcher } from '@trylinky/common';
import { UserPlus } from 'lucide-react';
import { FunctionComponent } from 'react';
import useSWR from 'swr';

function downloadVCard(config: ContactCardBlockConfig) {
  const blob = new Blob([buildVCard(config)], {
    type: 'text/vcard;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${config.name.replace(/[^\w.-]+/g, '-') || 'contact'}.vcf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export const ContactCard: FunctionComponent<BlockProps> = (props) => {
  const { data } = useSWR<{ blockData: ContactCardBlockConfig }>(
    `/blocks/${props.blockId}`,
    internalApiFetcher
  );

  const { blockData } = data || {};

  if (!blockData) return null;

  const subtitle = [blockData.jobTitle, blockData.organization]
    .filter(Boolean)
    .join(' · ');

  return (
    <CoreBlock {...props} className="flex items-center justify-between gap-4">
      <div className="flex flex-col min-w-0">
        <span className="text-lg font-bold text-sys-title-primary truncate">
          {blockData.name}
        </span>
        {subtitle && (
          <span className="text-sm text-sys-label-secondary truncate">
            {subtitle}
          </span>
        )}
      </div>
      <button
        type="button"
        disabled={props.isEditable}
        onClick={() => downloadVCard(blockData)}
        className="inline-flex shrink-0 items-center gap-2 rounded-full border border-sys-bg-border px-4 py-2 text-sm font-semibold text-sys-title-primary hover:opacity-80 transition-opacity disabled:cursor-default"
      >
        <UserPlus className="h-4 w-4" />
        Save contact
      </button>
    </CoreBlock>
  );
};
