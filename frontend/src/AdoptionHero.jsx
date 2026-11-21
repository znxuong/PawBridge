import React, { useRef, useState } from 'react';

const navigation = [
  { label: 'About', description: 'PawBridge connects rescued dogs with people ready to give them a home.' },
  { label: 'Categories', description: 'Explore dogs by age, size and activity level when the adoption catalog opens.' },
  { label: 'Services', description: 'PawBridge brings rescue reporting and dog adoption together.' },
  { label: 'Blog', description: 'Adoption stories and care guides will appear here.' },
  { label: 'FAQs', description: 'How do I adopt? Start by choosing a dog, then submit an application for the shelter to review.' },
];

const statistics = [
  ['500', 'Waiting for home'],
  ['856', 'Adopted last year'],
  ['410', 'Rescued'],
];

function PawPrint({ className }) {
  return (
    <svg className={className} viewBox="0 0 136 128" fill="currentColor" aria-hidden="true">
      <ellipse cx="18" cy="49" rx="13" ry="20" transform="rotate(-30 18 49)" />
      <ellipse cx="49" cy="26" rx="15" ry="23" transform="rotate(-11 49 26)" />
      <ellipse cx="85" cy="26" rx="15" ry="23" transform="rotate(11 85 26)" />
      <ellipse cx="117" cy="48" rx="13" ry="20" transform="rotate(28 117 48)" />
      <path d="M43 73c7-10 14-16 25-16s18 6 25 16c6 8 18 17 18 29 0 13-10 19-20 18-9-1-15-8-23-8s-15 7-24 8c-10 1-20-5-20-18 0-12 13-21 19-29Z" />
    </svg>
  );
}

export function AdoptionHero() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [panel, setPanel] = useState(null);
  const dialog = useRef(null);

  function showPanel(content) {
    setMenuOpen(false);
    setPanel(content);
    dialog.current.showModal();
  }

  function showDogs() {
    showPanel({
      label: 'Meet Our Dogs',
      description: 'The adoption catalog is in development. The dogs and statistics on this page illustrate the PawBridge frontend.',
    });
  }

  return (
    <div className="hero-shell relative isolate flex min-h-svh flex-col overflow-hidden bg-white">
      <PawPrint className="paw paw-top" />
      <header className="site-header relative z-10 mx-auto grid w-full items-center px-5 sm:px-10 lg:px-[6.5vw]">
        <a href="#home" className="brand justify-self-start" aria-label="Adopt me home">Adopt me</a>
        <nav id="primary-nav" aria-label="Main navigation" className={menuOpen ? 'navigation is-open' : 'navigation'}>
          {navigation.map(item => (
            <button key={item.label} type="button" onClick={() => showPanel(item)}>{item.label}</button>
          ))}
        </nav>
        <div className="flex items-center justify-self-end gap-2 sm:gap-3">
          <button type="button" className="outline-cta" onClick={showDogs}>Adopt Now</button>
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

      <main id="home" className="hero-main relative flex flex-1 flex-col items-center">
        <PawPrint className="paw paw-left" />
        <div className="side-indicator" aria-hidden="true"><i /><i /><i /><i /><span /></div>
        <section aria-labelledby="hero-title" className="hero-copy relative z-1 flex w-full flex-col items-center px-5 text-center">
          <h1 id="hero-title">Find Your Furry Friend Adopt<br className="hidden sm:block" /> a Dog Today!</h1>
          <p>Welcome to our dog adoption platform, where tails wag and hearts find their match. Start your adoption journey today.</p>
          <button type="button" className="primary-cta rounded-full" onClick={showDogs}>Meet Our Dogs</button>
          <dl className="statistics grid grid-cols-3" aria-label="Illustrative adoption statistics">
            {statistics.map(([value, label]) => (
              <div key={label} className="stat">
                <dt>{label}</dt><dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <img className="dog-lineup relative block w-full" src="/dog-lineup.webp" alt="Five happy dogs looking up" />
      </main>

      <dialog ref={dialog} aria-labelledby="panel-title" className="info-dialog">
        <div className="flex items-center justify-between gap-4">
          <h2 id="panel-title">{panel?.label}</h2>
          <form method="dialog"><button type="submit" className="close-dialog" aria-label="Close dialog">×</button></form>
        </div>
        <p>{panel?.description}</p>
      </dialog>
    </div>
  );
}
