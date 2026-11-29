'use client';
import { useContext, useEffect, useSyncExternalStore } from 'react';
import { getDictionary } from '../../i18n';
import { WindowsContext } from '../../windows/context';
import './states.css';

const subscribe = () => () => {};
const requestedPath = () => {
  try {
    return decodeURI(location.pathname);
  } catch {
    return location.pathname;
  }
};

/**
 * The 404 dialog (SDD 4.1.6, 7.12.2): red ✕ icon, message, the address that was asked for, "OK"
 * and "Post list". OK is a plain link to the home of the language, so the shell starts again with
 * the home windows (FR-115). Inside the window manager it is the body of the `error` window and
 * Post list closes it and opens the post list window; on the global 404 page, which has no window
 * manager, Post list is a link to the post list address (FR-116).
 */
export function ErrorDialog() {
  const windows = useContext(WindowsContext);
  // The server does not know the address; the browser reads it after hydration (FR-114).
  const path = useSyncExternalStore(subscribe, requestedPath, () => '');
  const locale = windows?.locale ?? (path.startsWith('/en/') ? 'en' : 'kr');
  const t = getDictionary(locale).states;

  useEffect(() => {
    if (!windows) document.documentElement.lang = locale === 'kr' ? 'ko' : 'en';
  }, [windows, locale]);

  return (
    <div className="error-dialog" role="alertdialog" aria-labelledby="error-dialog-message">
      <div className="error-dialog-main">
        <span className="error-icon" aria-hidden="true" />
        <div className="error-dialog-text">
          <p id="error-dialog-message" className="error-dialog-message">
            {t.notFound}
          </p>
          <p className="error-dialog-path">
            {t.requested}: <code data-field="path">{path}</code>
          </p>
        </div>
      </div>
      <div className="error-dialog-buttons">
        <a className="state-button" href={`/${locale}/`}>
          {t.ok}
        </a>
        {windows ? (
          <button
            type="button"
            className="state-button"
            onClick={() => {
              windows.dispatch({ type: 'close', id: 'error' });
              windows.open('posts');
            }}
          >
            {t.posts}
          </button>
        ) : (
          <a className="state-button" href={`/${locale}/posts/`}>
            {t.posts}
          </a>
        )}
      </div>
    </div>
  );
}
