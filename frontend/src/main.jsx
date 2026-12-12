import React from 'react';
import { createRoot } from 'react-dom/client';
import { I18nProvider } from './i18n.jsx';
import { AdoptionHero } from './AdoptionHero.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <I18nProvider>
    <AdoptionHero />
  </I18nProvider>,
);
