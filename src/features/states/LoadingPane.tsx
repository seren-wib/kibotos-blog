import './states.css';

/**
 * Loading state of a window body: hourglass, flowing block progress bar and the label
 * (SDD 4.1.6, 7.12.1, FR-112, DR-9). The frame passes the label from its window labels.
 */
export function LoadingPane({ label }: { label: string }) {
  return (
    <div className="loading-pane" data-loading role="status">
      <svg className="loading-hourglass" viewBox="0 0 16 16" width="32" height="32" aria-hidden="true">
        <path d="M3 1h10v2h-1v3l-2 2 2 2v3h1v2H3v-2h1v-3l2-2-2-2V3H3z" fill="currentColor" />
      </svg>
      <div className="loading-progress" aria-hidden="true">
        <span />
      </div>
      <p>{label}</p>
    </div>
  );
}
