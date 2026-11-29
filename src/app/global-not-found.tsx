import type { Metadata } from 'next';
import { ErrorDialog } from '@/features/states/ErrorDialog';
import { themeInitScript } from '@/shell/theme';
import '@/styles/globals.css';
import '@/windows/windows.css';
import '@/features/states/states.css';

// Every address no page was built for (SDD 4.1.6). Next.js serves this page as built, without the
// shell layout (`experimental.globalNotFound`), so a 404 never renders a page on request (SDD 4.8)
// and needs no content folder. It carries its own <html>: the 404 dialog on the sky colour. The
// dialog picks its language from the address in the browser.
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
