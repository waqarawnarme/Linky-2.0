'use client';

import { BlockProps } from '../ui';
import { CoreBlock } from '@/components/CoreBlock';
import { CountdownBlockConfig, getCountdownParts } from '@trylinky/blocks';
import { internalApiFetcher } from '@trylinky/common';
import { FunctionComponent, useEffect, useState } from 'react';
import useSWR from 'swr';

export const Countdown: FunctionComponent<BlockProps> = (props) => {
  const { data } = useSWR<{ blockData: CountdownBlockConfig }>(
    `/blocks/${props.blockId}`,
    internalApiFetcher
  );

  // Start without a clock so the server and first client render match, then
  // tick once a second in the browser.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { blockData } = data || {};

  if (!blockData) return null;

  const parts =
    now !== null ? getCountdownParts(blockData.targetDate, now) : null;

  const units: { label: string; value: number | undefined }[] = [
    { label: 'Days', value: parts?.days },
    { label: 'Hours', value: parts?.hours },
    { label: 'Min', value: parts?.minutes },
    { label: 'Sec', value: parts?.seconds },
  ];

  return (
    <CoreBlock
      {...props}
      className="flex flex-col items-center justify-center gap-3 text-center"
    >
      {blockData.title && (
        <h2 className="text-lg font-bold text-sys-title-primary">
          {blockData.title}
        </h2>
      )}
      {parts?.ended ? (
        <p className="text-2xl font-bold text-sys-title-primary">
          {blockData.endedMessage}
        </p>
      ) : (
        <div className="flex gap-3" aria-live="off">
          {units.map((unit) => (
            <div key={unit.label} className="flex flex-col items-center">
              <span className="text-3xl font-bold tabular-nums text-sys-title-primary">
                {unit.value === undefined
                  ? '--'
                  : String(unit.value).padStart(2, '0')}
              </span>
              <span className="text-xs uppercase text-sys-label-secondary">
                {unit.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </CoreBlock>
  );
};
