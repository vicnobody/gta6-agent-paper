import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/distill.css';
import { AppProvider } from './utils/i18n';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </React.StrictMode>
);
