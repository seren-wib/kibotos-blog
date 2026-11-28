'use client';
import { usePathname } from 'next/navigation';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

type Register = (path: string, node: ReactNode) => void;
const WindowContext = createContext<Register>(() => {});

// Shell-level window store. The modal slot itself is a live router boundary: keeping
// the slot node around does not keep the old route (it re-renders with the newest one).
// So each intercepted page hands its rendered body to this store through <RouteWindow>,
// and the store keeps one entry per pathname.
export function WindowHost({ modal }: { modal: ReactNode }) {
  const pathname = usePathname();
  const [windows, setWindows] = useState<Record<string, ReactNode>>({});
  const [count, setCount] = useState(0); // shell state: must survive opening windows (FR-32)
  const register: Register = (path, node) => setWindows((w) => (w[path] === node ? w : { ...w, [path]: node }));

  return (
    <WindowContext.Provider value={register}>
      <div data-testid="window-host">
        <button data-testid="counter" onClick={() => setCount(count + 1)}>
          shell state {count}
        </button>
        <button
          data-testid="open-glossary"
          onClick={() => window.history.pushState(null, '', `/${pathname.split('/')[1]}/glossary/`)}
        >
          open glossary
        </button>
        {pathname.endsWith('/glossary/') && <section data-testid="tool-glossary">glossary tool window</section>}
        {Object.entries(windows).map(([path, node]) => (
          <section key={path} data-window={path} data-active={path === pathname}>
            {node}
          </section>
        ))}
        {/* The slot renders only <RouteWindow>, which shows nothing itself. */}
        {modal}
      </div>
    </WindowContext.Provider>
  );
}

// Rendered by the intercepted page. `children` is the server-rendered body, already
// resolved to React elements, so it stays valid after the slot moves to another route.
export function RouteWindow({ path, children }: { path: string; children: ReactNode }) {
  const register = useContext(WindowContext);
  useEffect(() => {
    register(path, children);
  }, [path, children, register]);
  return null;
}
