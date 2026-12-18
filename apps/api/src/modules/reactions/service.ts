'use server';

import prisma from '@/lib/prisma';
import { captureException } from '@sentry/node';

const MAX_ALLOWED_REACTIONS_PER_IP = 16;

// We only support one reaction type for now
const REACTION_TYPE = 'love';

const TOTALS = 'totals';
const entryScope = (ipAddress: string) => `entries#${ipAddress}`;

export async function getReactionsForPageId({
  pageId,
  ipAddress,
}: {
  pageId: string;
  ipAddress: string;
}): Promise<{
  total: {
    [reactionType: string]: number;
  };
  current: {
    [reactionType: string]: number;
  };
}> {
  try {
    const rows = await prisma.pageReaction.findMany({
      where: {
        pageId,
        scope: { in: [TOTALS, entryScope(ipAddress)] },
      },
    });

    const result: {
      total: Record<string, number>;
      current: Record<string, number>;
    } = { total: {}, current: {} };

    for (const row of rows) {
      if (row.scope === TOTALS) {
        result.total[row.type] = row.count;
      } else {
        result.current[row.type] = row.count;
      }
    }

    return result;
  } catch (error) {
    console.error('Error getting reactions', error);
    captureException(error);
    return {
      total: {},
      current: {},
    };
  }
}

export async function incrementReaction({
  pageId,
  increment,
  ipAddress,
}: {
  pageId: string;
  increment: number;
  ipAddress: string;
}) {
  const bump = (scope: string) =>
    prisma.pageReaction.upsert({
      where: {
        pageId_scope_type: { pageId, scope, type: REACTION_TYPE },
      },
      create: { pageId, scope, type: REACTION_TYPE, count: increment },
      update: { count: { increment } },
    });

  await Promise.all([bump(entryScope(ipAddress)), bump(TOTALS)]);
}

export async function reactToResource(
  pageId: string,
  increment: number,
  ipAddress: string
) {
  const currentReactionsForPage = await getReactionsForPageId({
    pageId,
    ipAddress,
  });

  const currentTotal = currentReactionsForPage.total[REACTION_TYPE] || 0;
  const currentForIp = currentReactionsForPage.current[REACTION_TYPE] || 0;

  if (currentForIp >= MAX_ALLOWED_REACTIONS_PER_IP) {
    return {
      error: 'Max reactions reached',
      total: {
        [REACTION_TYPE]: currentTotal,
      },
      current: {
        [REACTION_TYPE]: currentForIp,
      },
    };
  }

  await incrementReaction({ pageId, increment, ipAddress });

  return {
    total: {
      [REACTION_TYPE]: currentTotal + increment,
    },
    current: {
      [REACTION_TYPE]: currentForIp + increment,
    },
  };
}
