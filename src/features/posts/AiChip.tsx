import type { Locale } from '../../content/types';
import { getDictionary } from '../../i18n';
import './posts.css';

/**
 * The "AI-generated" chip: a robot picture, the words and the review note as `title` (SDD 5.4.2,
 * FR-173, FR-174, FR-187). No hooks, so the post tables and the server-drawn post window share it.
 */
export function AiChip({ locale }: { locale: Locale }) {
  const { label, title } = getDictionary(locale).ai;
  return (
    <span className="ai-chip" data-ai-chip="" title={title}>
      <span className="ai-chip-robot" aria-hidden="true" />
      {label}
    </span>
  );
}
