import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { ConfirmProvider } from '../components/feedback/ConfirmProvider';
import { ToastProvider } from '../components/feedback/ToastProvider';

/** Renderiza uma tela com os mesmos provedores globais de main.tsx. */
export const renderView = (view: ReactElement) => render(<ToastProvider><ConfirmProvider>{view}</ConfirmProvider></ToastProvider>);
