'use client';
import { useEffect, useRef, useState } from 'react';
import type { Dictionary } from '../../i18n';

const SHOWN_MS = 2000;

/** Copies the code of the block it sits in (FR-63). The block is its parent `.code-block`. */
export function CopyButton({ labels }: { labels: Pick<Dictionary['post'], 'copy' | 'copied'> }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    const code = ref.current?.closest('.code-block')?.querySelector('pre')?.textContent ?? '';
    // Each highlighted line ends with its newline, the last one too.
    const text = code.replace(/\n$/, '');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // No clipboard permission: the code stays selectable by hand.
    }
  };

  return (
    <button ref={ref} type="button" className="copy-button" onClick={copy}>
      {copied ? labels.copied : labels.copy}
    </button>
  );
}
