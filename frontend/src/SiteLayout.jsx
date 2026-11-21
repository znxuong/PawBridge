import React, { useState } from 'react';

const navigation = [
  { label: 'About', url: '/#about' },
  { label: 'Adopt', url: '/adopt/' },
  { label: 'Rescue', url: '/#rescue' },
  { label: 'Guides', url: '/#guides' },
  { label: 'FAQs', url: '/#faqs' },
];

export function SiteHeader({ adoptionPage = false }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header relative z-10 mx-auto grid w-full items-center px-5 sm:px-10 lg:px-[6.5vw]">
      <a href="/" className="brand justify-self-start" aria-label="PawBridge home">PawBridge</a>
      <nav id="primary-nav" aria-label="Main navigation" className={menuOpen ? 'navigation is-open' : 'navigation'}>
        {navigation.map(item => (
          <a key={item.url} href={item.url} aria-current={adoptionPage && item.url === '/adopt/' ? 'page' : undefined} onClick={() => setMenuOpen(false)}>{item.label}</a>
        ))}
      </nav>
      <div className="flex items-center justify-self-end gap-2 sm:gap-3">
        {adoptionPage ? <a className="outline-cta" href="/#rescue">Report a rescue</a> : <a className="outline-cta" href="/adopt/">Adopt Now</a>}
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
  return (
    <footer className="content-wrap adoption-footer">
      <a className="brand" href="/">PawBridge</a>
      <p>Pet rescue and adoption</p>
      <div className="flex flex-wrap gap-x-5">
        <a className="text-action" href="/adopt/">Browse pets</a>
        <a className="text-action" href="/photo-credits.txt">Photo credits</a>
      </div>
    </footer>
  );
}
