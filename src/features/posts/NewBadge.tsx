import './posts.css';

/**
 * The rainbow, bouncing "NEW!" marker shown next to today's posts in the browser (SDD 4.10.7,
 * 5.6.5, FR-147, FR-221). Both CSS animations stop under `prefers-reduced-motion: reduce` (NFR-31).
 */
export function NewBadge() {
  return (
    <span className="new-badge" data-new-badge="">
      NEW!
    </span>
  );
}
