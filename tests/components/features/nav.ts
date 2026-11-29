import { vi } from 'vitest';

// The mocked `next/navigation` state. Kept apart from the harness so the mock factory can import it
// without loading the window manager first.
export const nav = { pathname: '/kr/', router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() } };

export const navigationMock = () => ({ usePathname: () => nav.pathname, useRouter: () => nav.router });
