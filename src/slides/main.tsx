import React from 'react';
import ReactDOM from 'react-dom/client';
import { AppProvider } from '../utils/i18n';
import '../styles/distill.css';
import './slides.css';
import { SlidesApp } from './SlidesApp';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppProvider defaultTheme="dark" themeStorageKey="gta6-slides-theme" syncUrl={false}>
      <SlidesApp />
    </AppProvider>
  </React.StrictMode>
);
