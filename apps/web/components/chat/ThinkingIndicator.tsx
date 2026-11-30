'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { modelName, modelProvider } from '@/lib/models';
import { ProviderLogo } from '@/components/marketing/BrandLogos';

/**
 * What shows between "sent" and the first visible character of the answer.
 *
 * A shimmering word that changes while it waits (the Claude pattern), the
 * answering model's logo, and a seconds counter once the wait is noticeable.
 * Built only from signals the client already has. No reasoning text: on
 * ai@4.3.19 the server does not stream it, and turning it on touches the
 * thinking-block path behind the blank-bubble outage (lib/chat/stream-repair.ts).
 */

// Calm verbs, no jokes, and none of them claim a step that may not be
// happening ("Writing" would be a lie before the first character lands).
const WORDS = ['Thinking', 'Reasoning', 'Considering', 'Connecting ideas', 'Pulling it together'];
const WORD_MS = 2600;

/** Answering model's logo, or the Modus mark when the model is not known yet. */
export function AnswerMark({ modelId, className = '' }: { modelId?: string; className?: string }) {
  const provider = modelId ? modelProvider(modelId) : '';
  const logo = provider ? <ProviderLogo provider={provider} className="w-4 h-4" /> : null;
  return (
    <div className={`w-7 h-7 flex items-center justify-center shrink-0 text-text ${className}`} aria-hidden>
      {logo ?? (
        <>
          <Image src="/logo.png" alt="" width={18} height={18} className="dark:hidden" />
          <Image src="/logo-dark.png" alt="" width={18} height={18} className="hidden dark:block" />
        </>
      )}
    </div>
  );
}

export default function ThinkingIndicator({
  modelId,
  toolRunning = false,
  startedAt,
}: {
  /** The model answering, when known (Auto pick or a manual choice). */
  modelId?: string;
  /** True while a tool call is in flight; ToolActivity already names the tool. */
  toolRunning?: boolean;
  /** When the wait began (ms epoch), so a remount does not reset the timer. */
  startedAt: number;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  const elapsed = Math.max(0, now - startedAt);
  const secs = Math.floor(elapsed / 1000);
  // Walk the list once, then rest on the last word instead of looping back to
  // "Thinking", which would read as starting over.
  const word = toolRunning ? 'Working' : WORDS[Math.min(WORDS.length - 1, Math.floor(elapsed / WORD_MS))];
  const name = modelId ? modelName(modelId) : undefined;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="flex items-center gap-2.5"
      role="status"
      aria-live="polite"
      aria-label={`Thinking${name ? ` with ${name}` : ''}`}
    >
      <AnswerMark modelId={modelId} className="thinking-avatar" />
      <div className="flex items-baseline gap-2 text-sm min-w-0">
        <span className="relative inline-flex overflow-hidden h-5 items-center">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={word}
              initial={{ opacity: 0, y: 10, filter: 'blur(2px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(2px)' }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="thinking-shimmer font-medium whitespace-nowrap"
            >
              {word}
            </motion.span>
          </AnimatePresence>
        </span>
        <AnimatePresence>
          {secs >= 3 && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-muted/70 text-xs tabular-nums"
            >
              {secs}s
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

/** The small line left on a finished answer: "Thought for 6s". */
export function ThoughtFor({ ms }: { ms: number }) {
  const secs = Math.max(1, Math.round(ms / 1000));
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="text-muted text-xs"
    >
      Thought for {secs}s
    </motion.div>
  );
}
