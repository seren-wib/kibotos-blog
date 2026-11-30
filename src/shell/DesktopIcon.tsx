'use client';

// Hand-drawn pictures under public/icons (DR-13). Every other id is a top category and gets the folder.
const PICTURES = new Set(['latest', 'glossary', 'playground', 'profile']);

/** One desktop icon: a button with a picture, a name and an optional count (FR-3, FR-4, FR-6, FR-7). */
export function DesktopIcon({
  id,
  name,
  sub,
  selected,
  phone,
  onSelect,
  onOpen,
}: {
  id: string;
  name: string;
  sub?: string;
  selected: boolean;
  phone: boolean;
  onSelect: (id: string) => void;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      className="desktop-icon"
      data-icon={id}
      aria-pressed={selected}
      onClick={(e) => {
        e.stopPropagation();
        if (phone) onOpen();
        else onSelect(id);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (!phone) onOpen();
      }}
    >
      <span className="desktop-icon-picture" aria-hidden="true">
        {id === 'profile' ? (
          <span className="desktop-icon-portrait">
            {/* eslint-disable-next-line @next/next/no-img-element -- the framed logo, same file as the profile window */}
            <img src="/logo.png" alt="" width={36} height={44} draggable={false} />
          </span>
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element -- 64px pixel art, no resizing needed */
          <img src={`/icons/${PICTURES.has(id) ? id : 'folder'}.svg`} alt="" width={64} height={64} draggable={false} />
        )}
      </span>
      <span className="desktop-icon-name">{name}</span>
      {sub && <span className="desktop-icon-sub">{sub}</span>}
    </button>
  );
}
