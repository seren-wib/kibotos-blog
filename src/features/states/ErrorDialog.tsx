'use client';
import { useSyncExternalStore } from 'react';
import { useDictionary, useShellData } from '../../shell/ShellProvider';
import { useWindows } from '../../windows/useWindows';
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
 * Body of the `error` window, the 404 dialog (SDD 4.1.6, 7.12.2): red ✕ icon, message, the
 * address that was asked for, "OK" and "Post list". OK is a plain link to the home of the
 * language, so the shell starts again with the home windows (FR-115). Post list closes this
 * dialog and opens the post list window (FR-116).
 */
export function ErrorDialog() {
  const { locale } = useShellData();
  const t = useDictionary().states;
  const { dispatch, open } = useWindows();
  // The server does not render the address; the browser reads it after hydration (FR-114).
  const path = useSyncExternalStore(subscribe, requestedPath, () => '');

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
        <button
          type="button"
          className="state-button"
          onClick={() => {
            dispatch({ type: 'close', id: 'error' });
            open('posts');
          }}
        >
          {t.posts}
        </button>
      </div>
    </div>
  );
}
