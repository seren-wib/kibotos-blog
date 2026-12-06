'use client';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { profile } from '../../data/profile';
import { useDictionary, useShellData } from '../../shell/ShellProvider';
import './profile.css';

const TABS = ['intro', 'interests', 'skills', 'contact'] as const;
type Tab = (typeof TABS)[number];

/**
 * Profile window (SDD 4.6.3, 7.10): a tab dialog of four tabs. Only the chosen tab's panel is
 * drawn (FR-95). The tabs are `button`s in a `tablist`; the arrow keys move between them (NFR-14).
 * A link to the portfolio sits in the tab row, outside the `tablist`, so every tab shows it and the window keeps four tabs (FR-96).
 * The contact tab links GitHub, LinkedIn, email, this language's full feed and the portfolio (FR-96).
 */
export function ProfileWindow() {
  const { locale } = useShellData();
  const t = useDictionary().profile;
  const p = profile[locale];
  const [tab, setTab] = useState<Tab>('intro');
  const id = useId();
  const buttons = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const to = e.key === 'Home' ? TABS[0] : e.key === 'End' ? TABS[TABS.length - 1] : null;
    if (!step && !to) return;
    e.preventDefault();
    const next = to ?? TABS[(TABS.indexOf(tab) + step + TABS.length) % TABS.length];
    setTab(next);
    buttons.current[next]?.focus();
  };

  const contact = [
    { key: 'github', label: t.github, href: p.contact.github, text: p.contact.github.replace(/^https:\/\//, '') },
    { key: 'linkedin', label: t.linkedin, href: p.contact.linkedin, text: p.contact.linkedin.replace(/^https:\/\//, '') },
    { key: 'email', label: t.email, href: `mailto:${p.contact.email}`, text: p.contact.email },
    { key: 'rss', label: t.rss, href: p.contact.rss, text: p.contact.rss },
    { key: 'portfolio', label: t.portfolio, href: p.contact.portfolio, text: p.contact.portfolio },
  ];

  return (
    <div className="profile-window">
      <header className="profile-head">
        <span className="profile-portrait">
          {/* eslint-disable-next-line @next/next/no-img-element -- pixel logo, no resizing needed */}
          <img src="/logo.png" alt="" width={80} height={98} />
        </span>
        <div>
          <p className="profile-name">{p.name}</p>
          <p className="profile-role">{p.role}</p>
        </div>
      </header>
      <div className="profile-tabrow">
        <div className="profile-tabs" role="tablist" aria-label={t.tabs}>
          {TABS.map((key) => (
            <button
              key={key}
              ref={(el) => {
                buttons.current[key] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-${key}`}
              aria-selected={tab === key}
              aria-controls={`${id}-panel`}
              tabIndex={tab === key ? 0 : -1}
              onClick={() => setTab(key)}
              onKeyDown={onKeyDown}
            >
              {t[key]}
            </button>
          ))}
        </div>
        <a className="profile-portfolio" href={p.contact.portfolio}>
          {t.portfolio}
        </a>
      </div>
      <div className="profile-panel" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`} tabIndex={0}>
        {tab === 'intro' && p.intro.map((text) => <p key={text}>{text}</p>)}
        {tab === 'interests' && (
          <ul>
            {p.interests.map((item) => (
              <li key={item.title}>
                <strong>{item.title}</strong>: {item.text}
              </li>
            ))}
          </ul>
        )}
        {tab === 'skills' && (
          <ul>
            {p.skills.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
        )}
        {tab === 'contact' && (
          <dl className="profile-contact">
            {contact.map((c) => (
              <div key={c.key}>
                <dt>{c.label}</dt>
                <dd>
                  <a href={c.href} {...(c.href.startsWith('https:') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                    {c.text}
                  </a>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}
