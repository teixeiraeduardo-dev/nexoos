import '@fontsource-variable/geist';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-600.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { GlassRefraction } from './components/glass/GlassRefraction';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/feedback/ToastProvider';
import { ConfirmProvider } from './components/feedback/ConfirmProvider';
import './styles/index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <GlassRefraction />
    <ToastProvider>
      <ConfirmProvider>
        <AuthProvider><App /></AuthProvider>
      </ConfirmProvider>
    </ToastProvider>
  </React.StrictMode>
);
