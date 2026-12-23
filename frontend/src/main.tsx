import '@fontsource-variable/geist';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-600.css';
import React from 'react';
import { flushSync } from 'react-dom';
import ReactDOM from 'react-dom/client';
import App from './App';
import { GlassRefraction } from './components/glass/GlassRefraction';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/feedback/ToastProvider';
import { ConfirmProvider } from './components/feedback/ConfirmProvider';
import { setGlassTempo } from './components/liquid-glass/engine';
import { glassTokens } from './components/liquid-glass/controls/glass/tokens';
import { restoreAppearance } from './lib/appearance';
import { avoidSoftwareWebGL, withWebGL } from './lib/graphics';
import './styles/index.css';

// Menus e listas abrem no tempo curto do kit: este é um app de uso diário.
setGlassTempo('quick');
// Sem isto a primeira caixa ou chave da página só aparece depois que o renderizador chega. Sem WebGL o kit avisa por conta própria.
import('./components/liquid-glass/controls/glass/runtime').then(({ getGlassRuntime }) => withWebGL(getGlassRuntime)).catch(() => undefined);
// As caixas e chaves desenhadas em canvas não leem CSS; recebem aqui as cores das superfícies do app.
Object.assign(glassTokens.dark, {
  surface: '#1b2130', track: '#2e374d', frostCenter: '#232a3c', frostEdge: '#1b2130', well: 'rgba(214, 222, 245, 0.16)',
});
avoidSoftwareWebGL();
restoreAppearance();

// Montagem síncrona: a primeira pintura já traz a tela de carregamento, sem um quadro vazio antes dela.
flushSync(() => ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <GlassRefraction />
    <ToastProvider>
      <ConfirmProvider>
        <AuthProvider><App /></AuthProvider>
      </ConfirmProvider>
    </ToastProvider>
  </React.StrictMode>
));
