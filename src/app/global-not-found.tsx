import type { Metadata } from 'next';
import { LOCALES, type Locale } from '@/content/types';
import { getDictionary } from '@/i18n';
import { themeInitScript } from '@/shell/theme';
import '@/styles/globals.css';
import '@/windows/windows.css';
import '@/features/states/states.css';

// Every address no page was built for (SDD 4.1.6). Next.js serves this page as built, without the
// shell layout (`experimental.globalNotFound`), so a 404 never renders a page on request (SDD 4.8)
// and needs no content folder. It carries its own <html>: the 404 dialog on the sky colour.
export const metadata: Metadata = { title: '404 | kibotos.dev', robots: { index: false } };

// Fills in the requested address and shows the dialog of its language (kr unless the path starts
// with /en/). Without JavaScript the Korean dialog shows without the address.
const SCRIPT = `(function(){var p=location.pathname,d=document.documentElement,s;if(p.indexOf('/en/')===0){d.lang='en';d.setAttribute('data-locale','en')}try{s=decodeURI(p)}catch(e){s=p}document.querySelectorAll('[data-field="path"]').forEach(function(e){e.textContent=s})})()`;

function Dialog({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const t = dict.states;
  return (
    <section
      className="window"
      data-kind="error"
      data-dialog=""
      data-active="true"
      data-locale-block={locale}
      aria-labelledby={`error-title-${locale}`}
    >
      <div className="window-bar">
        <span className="window-icon" data-icon="error" aria-hidden="true" />
        <h2 id={`error-title-${locale}`} className="window-title">
          {dict.window.error}
        </h2>
      </div>
      <div className="window-body">
        <div className="error-dialog" role="alertdialog" aria-labelledby={`error-message-${locale}`}>
          <div className="error-dialog-main">
            <span className="error-icon" aria-hidden="true" />
            <div className="error-dialog-text">
              <p id={`error-message-${locale}`} className="error-dialog-message">
                {t.notFound}
              </p>
              <p className="error-dialog-path">
                {t.requested}: <code data-field="path" />
              </p>
            </div>
          </div>
          <div className="error-dialog-buttons">
            <a className="state-button" href={`/${locale}/`}>
              {t.ok}
            </a>
            <a className="state-button" href={`/${locale}/posts/`}>
              {t.posts}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function GlobalNotFound() {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript() }} />
      </head>
      <body className="error-page">
        {LOCALES.map((locale) => (
          <Dialog key={locale} locale={locale} />
        ))}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      </body>
    </html>
  );
}
