import React from 'react';
import { AdoptionContent } from './AdoptionContent.jsx';
import { SiteFooter, SiteHeader } from './SiteLayout.jsx';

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
  return (
    <>
      <SiteHeader />
      <main>
        <div className="hero-shell relative isolate flex flex-col overflow-hidden bg-white">
          <PawPrint className="paw paw-top" />
          <section id="home" className="hero-main relative flex flex-1 flex-col items-center" aria-labelledby="hero-title">
            <PawPrint className="paw paw-left" />
            <div className="side-indicator" aria-hidden="true"><i /><i /><i /><i /><span /></div>
            <section aria-labelledby="hero-title" className="hero-copy relative z-1 flex w-full flex-col items-center px-5 text-center">
              <h1 id="hero-title">Find Your New Best Friend.<br className="hidden sm:block" /> Adopt a Pet Today!</h1>
              <p>Meet rescued pets of all kinds and find a companion who fits your home and your life.</p>
              <a href="/adopt/" className="primary-cta rounded-full">Meet Our Pets</a>
              <dl className="statistics grid grid-cols-3" aria-label="Illustrative adoption statistics">
                {statistics.map(([value, label]) => (
                  <div key={label} className="stat">
                    <dt>{label}</dt><dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <div className="hero-visual relative w-full">
              <img className="pet-lineup block w-full" src="/pet-lineup.webp" alt="A dog, rabbit, cat, hamster, bird and tortoise together" width="2172" height="724" />
            </div>
          </section>
        </div>
        <AdoptionContent />
      </main>
      <SiteFooter />
    </>
  );
}
