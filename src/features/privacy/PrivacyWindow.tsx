'use client';
import { collected } from '../../data/privacy/collected';
import { PRIVACY_UPDATED, privacyPolicy } from '../../data/privacy/policy';
import { SITE } from '../../data/site';
import { clearConsent, reloadDocument } from '../../shell/consent';
import { useShellData } from '../../shell/ShellProvider';
import './privacy.css';

function chooseConsentAgain() {
  clearConsent(window.localStorage);
  reloadDocument();
}

/**
 * Privacy policy window (SDD 4.10.11, 5.6.10, FR-249 ~ FR-254, FR-261, FR-268).
 * Renders the full policy and the table generated from `collected.ts` directly in server HTML
 * when entered at `/<locale>/privacy/`, and inside the window manager when opened from the shell.
 */
export function PrivacyWindow() {
  const { locale } = useShellData();
  const doc = privacyPolicy[locale];

  return (
    <article className="privacy-window">
      <header className="privacy-head">
        <h1>{doc.title}</h1>
        <p className="privacy-updated">
          {doc.updatedLabel}: <time dateTime={PRIVACY_UPDATED}>{PRIVACY_UPDATED}</time>
        </p>
      </header>
      {doc.sections.map((section) => (
        <section key={section.id} className="privacy-section">
          <h2>{section.heading}</h2>
          {section.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
          {section.includeTable && (
            <div className="privacy-table-wrap">
              <table className="privacy-table">
                <thead>
                  <tr>
                    <th scope="col">{doc.tableHeaders.tool}</th>
                    <th scope="col">{doc.tableHeaders.data}</th>
                    <th scope="col">{doc.tableHeaders.where}</th>
                    <th scope="col">{doc.tableHeaders.purpose}</th>
                    <th scope="col">{doc.tableHeaders.consent}</th>
                  </tr>
                </thead>
                <tbody>
                  {collected.map((item) => (
                    <tr key={item.id}>
                      <td>{item.tool[locale]}</td>
                      <td>{item.data[locale]}</td>
                      <td>{item.where[locale]}</td>
                      <td>{item.purpose[locale]}</td>
                      <td>{item.consentNote[locale]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {section.includeAdsLink && (
            <p>
              <a href={SITE.adsSettingsUrl} target="_blank" rel="noopener noreferrer">
                {doc.adsLinkLabel}
              </a>
            </p>
          )}
          {section.includeResetConsent && (
            <p>
              <button type="button" onClick={chooseConsentAgain}>
                {doc.resetConsentLabel}
              </button>
            </p>
          )}
        </section>
      ))}
    </article>
  );
}
