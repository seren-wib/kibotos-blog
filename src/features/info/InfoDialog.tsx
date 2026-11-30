'use client';
import { useContext } from 'react';
import { SITE } from '../../data/site';
import { useDictionary, useShellData } from '../../shell/ShellProvider';
import { WindowsContext } from '../../windows/context';
import type { WindowState } from '../../windows/types';
import { pathOfWindow } from '../../windows/url';
import './info.css';

const FIXED_ICONS = new Set(['latest', 'glossary', 'playground', 'profile']);

/**
 * Site info dialog (FR-214) and desktop icon properties dialog (FR-219), both rendered inside
 * the `info` dialog window kind (SDD 4.10.6).
 */
export function InfoDialog({ window: win }: { window?: WindowState }) {
  const { locale, tree } = useShellData();
  const dict = useDictionary();
  const windows = useContext(WindowsContext);
  const subject = win?.params?.subject ?? 'site';
  const iconId = win?.params?.iconId;
  const close = (
    <div className="info-actions">
      <button type="button" onClick={() => win && windows?.dispatch({ type: 'close', id: win.id })}>
        {dict.states.ok}
      </button>
    </div>
  );

  if (subject === 'icon' && iconId) {
    const folder = tree.find((node) => node.key === iconId);
    const isFixed = FIXED_ICONS.has(iconId);
    const name = folder
      ? folder.label
      : isFixed
        ? dict.desktop[iconId as 'latest' | 'glossary' | 'playground' | 'profile']
        : iconId;
    const kindLabel = folder ? dict.info.kindFolder : dict.info.kindWindow;
    const path = folder
      ? folder.path
      : isFixed
        ? (pathOfWindow(iconId as 'latest' | 'glossary' | 'playground' | 'profile', locale) ?? `/${locale}/`)
        : `/${locale}/`;

    const picture = iconId === 'profile' ? '/logo.png' : isFixed ? `/icons/${iconId}.svg` : '/icons/folder.svg';
    return (
      <div className="info-dialog">
        {/* eslint-disable-next-line @next/next/no-img-element -- 32px pixel icon, no resizing needed */}
        <img
          src={picture}
          alt=""
          width={32}
          height={iconId === 'profile' ? 39 : 32}
          className={iconId === 'profile' ? 'info-icon info-logo' : 'info-icon'}
        />
        <dl className="info-props">
          <div>
            <dt>{dict.info.name}</dt>
            <dd>{name}</dd>
          </div>
          <div>
            <dt>{dict.info.kind}</dt>
            <dd>{kindLabel}</dd>
          </div>
          <div>
            <dt>{dict.info.address}</dt>
            <dd>
              <code>{path}</code>
            </dd>
          </div>
          {folder && (
            <div>
              <dt>{dict.info.posts}</dt>
              <dd>{dict.count.posts(folder.count)}</dd>
            </div>
          )}
        </dl>
        {close}
      </div>
    );
  }

  return (
    <div className="info-dialog">
      <div className="info-site-head">
        {/* eslint-disable-next-line @next/next/no-img-element -- pixel logo, no resizing needed */}
        <img src="/logo.png" alt="" width={40} height={48} className="info-logo" />
        <div>
          <p className="info-site-name">{SITE.name}</p>
          <p className="info-site-desc">{dict.info.description}</p>
        </div>
      </div>
      <dl className="info-props">
        <div>
          <dt>{dict.info.source}</dt>
          <dd>
            <a href={SITE.repoUrl} target="_blank" rel="noopener noreferrer">
              {SITE.repoUrl.replace(/^https:\/\//, '')}
            </a>
          </dd>
        </div>
        <div>
          <dt>{dict.info.fonts}</dt>
          <dd>{dict.info.fontLicense}</dd>
        </div>
      </dl>
      {close}
    </div>
  );
}
