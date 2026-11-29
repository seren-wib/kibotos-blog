'use client';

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
      <span className="desktop-icon-picture" aria-hidden="true" />
      <span className="desktop-icon-name">{name}</span>
      {sub && <span className="desktop-icon-sub">{sub}</span>}
    </button>
  );
}
