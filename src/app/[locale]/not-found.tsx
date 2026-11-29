import { NotFound } from '@/features/states/NotFound';

// The 404 inside the shell (SDD 4.1.6, FR-114): the shell layout draws around it on a request, and the
// window manager starts with the error window. Next.js sends this file in the RSC payload of every page
// under [locale], so it stays a small server component.
export default function LocaleNotFound() {
  return <NotFound />;
}
