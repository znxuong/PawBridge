import React from 'react';
import { createRoot } from 'react-dom/client';
import { I18nProvider } from './i18n.jsx';
import './styles.css';
import './admin.css';
import { AdminDashboard } from './AdminDashboard.jsx';
import { AccountPage } from './AccountPage.jsx';

createRoot(document.getElementById('root')).render(
  <I18nProvider>
    <AccountPage adminOnly>{signOut => <AdminDashboard signOut={signOut} />}</AccountPage>
  </I18nProvider>,
);
