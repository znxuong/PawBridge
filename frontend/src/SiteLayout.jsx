import React, { useState } from 'react';
import { useI18n } from './i18n.jsx';

export function SiteHeader({ adoptionPage = false, adminPage = false, accountPage = false }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { lang, setLang, t } = useI18n();

  const navigation = [
    { label: t.navAbout, url: '/#about' },
    { label: t.navAdopt, url: '/adopt/' },
    { label: t.navRescue, url: '/#rescue' },
    { label: t.navGuides, url: '/#guides' },
    { label: lang === 'vi' ? 'Tài khoản' : 'Account', url: '/account/' },
  ];

  function isCurrent(url) {
    if (adoptionPage && url === '/adopt/') return 'page';
    if (accountPage && url === '/account/') return 'page';
    return undefined;
  }

  return (
    <header className="site-header relative z-10 mx-auto grid w-full items-center px-5 sm:px-10 lg:px-[6.5vw]">
      <a href="/" className="brand justify-self-start" aria-label="PawBridge home">PawBridge</a>
      <nav id="primary-nav" aria-label="Main navigation" className={menuOpen ? 'navigation is-open' : 'navigation'}>
        {navigation.map(item => (
          <a key={item.url} href={item.url} aria-current={isCurrent(item.url)} onClick={() => setMenuOpen(false)}>{item.label}</a>
        ))}
      </nav>
      <div className="flex items-center justify-self-end gap-2 sm:gap-3">
        <div className="lang-switch" role="group" aria-label="Language switcher">
          <button type="button" className={lang === 'vi' ? 'is-active' : ''} aria-pressed={lang === 'vi'} onClick={() => setLang('vi')}>VI</button>
          <button type="button" className={lang === 'en' ? 'is-active' : ''} aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
        </div>
        {adminPage ? (
          <a className="outline-cta" href="/">{t.ctaBackHome}</a>
        ) : adoptionPage ? (
          <a className="outline-cta" href="/#rescue">{t.ctaReportRescue}</a>
        ) : (
          <a className="outline-cta" href="/adopt/">{t.ctaAdoptNow}</a>
        )}
        <button
          type="button"
          className="menu-toggle"
          aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-controls="primary-nav"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(open => !open)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d={menuOpen ? 'm5 5 14 14M19 5 5 19' : 'M3 6h18M3 12h18M3 18h18'} />
          </svg>
        </button>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <footer className="content-wrap adoption-footer">
      <a className="brand" href="/">PawBridge</a>
      <p>{t.footerTagline}</p>
      <div className="flex flex-wrap gap-x-5">
        <a className="text-action" href="/adopt/">{t.footerBrowse}</a>
        <a className="text-action" href="/admin/">{t.footerAdmin}</a>
        <a className="text-action" href="/photo-credits.txt">{t.footerCredits}</a>
      </div>
    </footer>
  );
}
