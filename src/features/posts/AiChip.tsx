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
      <svg className="ai-chip-robot" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="4" y="0" width="2" height="2" />
        <rect x="2" y="2" width="6" height="6" />
        <rect className="ai-chip-eye" x="3" y="4" width="1" height="1" />
        <rect className="ai-chip-eye" x="6" y="4" width="1" height="1" />
      </svg>
      {label}
    </span>
  );
}
