import React from 'react';
import { createRoot } from 'react-dom/client';
import { AccountPage } from './AccountPage.jsx';
import { I18nProvider } from './i18n.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <I18nProvider><AccountPage /></I18nProvider>,
);
