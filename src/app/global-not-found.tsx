import type { Metadata } from 'next';
import { ErrorDialog } from '@/features/states/ErrorDialog';
import { themeInitScript } from '@/shell/theme';
import '@/styles/globals.css';
import '@/windows/windows.css';
import '@/features/states/states.css';

// Addresses that match no layout (SDD 4.1.6, 4.8.1 row 10): a dotted path outside the languages such
// as /foo.php, which proxy.ts leaves alone. Addresses under a language get the 404 inside the shell
// (`[locale]/not-found.tsx`). Next.js draws this page without any layout (`experimental.globalNotFound`),
// so it carries its own <html>: the 404 dialog on the sky colour. The dialog picks its language from
// the address in the browser.
export const metadata: Metadata = { title: '404 | kibotos.dev', robots: { index: false } };

export default function GlobalNotFound() {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript() }} />
      </head>
      <body className="error-page">
        <section className="window" data-kind="error" data-dialog="" data-active="true" aria-labelledby="error-title">
          <div className="window-bar">
            <span className="window-icon" data-icon="error" aria-hidden="true" />
            <h2 id="error-title" className="window-title">
              kibotos.dev
            </h2>
          </div>
          <div className="window-body">
            <ErrorDialog />
          </div>
        </section>
      </body>
    </html>
  );
}
