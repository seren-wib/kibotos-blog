import { notFound } from 'next/navigation';

// Any path under a locale that no other route matches. Calling notFound() here
// renders app/[locale]/not-found.tsx inside the shell layout (FR-114).
export default function CatchAll() {
  notFound();
}
