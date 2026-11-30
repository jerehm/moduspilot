'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { modelName } from '@/lib/models';

/**
 * What shows between "sent" and the first visible character of the answer.
 *
 * Replaces the three bouncing dots. A shimmering "Thinking" label (the
 * ChatGPT / Claude pattern) plus one quiet status line built only from signals
 * the client already has: which model is answering, whether a tool is running,
 * and how long it has been. No reasoning text is shown: on ai@4.3.19 the server
 * does not stream it, and turning it on touches the thinking-block path that
 * caused the blank-bubble outage (lib/chat/stream-repair.ts). That is Phase 2.
 */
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
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const secs = Math.max(0, Math.floor((now - startedAt) / 1000));
  const label = toolRunning ? 'Working' : 'Thinking';
  const name = modelId ? modelName(modelId) : undefined;
  // The status line earns its place only once the wait is noticeable.
  const status = secs >= 3 ? `${secs}s` : undefined;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="flex items-center gap-2.5"
      role="status"
      aria-live="polite"
      aria-label={`${label}${name ? ` with ${name}` : ''}`}
    >
      <div className="thinking-avatar w-7 h-7 rounded-full surface-tint border border-tint flex items-center justify-center shrink-0">
        <Image src="/logo.png" alt="" width={14} height={14} className="opacity-75 dark:hidden" />
        <Image src="/logo-dark.png" alt="" width={14} height={14} className="opacity-75 hidden dark:block" />
      </div>
      <div className="flex items-baseline gap-2 text-sm min-w-0">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={label}
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.2 }}
            className="thinking-shimmer font-medium"
          >
            {label}
          </motion.span>
        </AnimatePresence>
        {name && <span className="text-muted text-xs truncate">{name}</span>}
        <AnimatePresence>
          {status && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-muted/70 text-xs tabular-nums"
            >
              {status}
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
