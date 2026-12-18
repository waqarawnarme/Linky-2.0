'use client';

import { TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';

const storageKey = (pageId: string) => `linky-content-warning-${pageId}`;

/**
 * A click-through warning shown before a page the owner marked as sensitive.
 * It hides the page visually until the visitor chooses to continue, and
 * remembers that choice for the rest of the browser session.
 */
export function ContentWarningGate({ pageId }: { pageId: string }) {
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(storageKey(pageId)) === '1') {
        setAccepted(true);
      }
    } catch {
      // Storage can be blocked; the visitor simply sees the warning again.
    }
  }, [pageId]);

  useEffect(() => {
    document.body.style.overflow = accepted ? '' : 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [accepted]);

  if (accepted) return null;

  const accept = () => {
    try {
      sessionStorage.setItem(storageKey(pageId), '1');
    } catch {
      // Ignore: see above.
    }
    setAccepted(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="content-warning-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-2xl p-6"
    >
      <div className="max-w-sm w-full rounded-3xl bg-white dark:bg-zinc-900 p-6 text-center shadow-xl">
        <TriangleAlert className="mx-auto h-8 w-8 text-amber-500" />
        <h1
          id="content-warning-title"
          className="mt-3 text-lg font-bold text-zinc-900 dark:text-white"
        >
          Sensitive content
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
          The owner of this page has marked it as possibly sensitive. Do you
          want to continue?
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            onClick={accept}
            className="w-full rounded-full bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900"
          >
            Continue
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.history.length > 1) {
                window.history.back();
              } else {
                window.location.href = '/';
              }
            }}
            className="w-full rounded-full px-4 py-2.5 text-sm font-semibold text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/10"
          >
            Go back
          </button>
        </div>
      </div>
    </div>
  );
}
