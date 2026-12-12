import React from 'react';
import { createRoot } from 'react-dom/client';
import { I18nProvider } from './i18n.jsx';
import { SiteFooter, SiteHeader } from './SiteLayout.jsx';
import { PetLookbook } from './PetLookbook.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <I18nProvider>
    <div className="adopt-nav"><SiteHeader adoptionPage /></div>
    <main><PetLookbook /></main>
    <SiteFooter />
  </I18nProvider>,
);
