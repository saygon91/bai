import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { getTelegram } from '../platform/telegram';
import { App } from './App';
import './styles.css';

const tg = getTelegram();
tg?.ready();
tg?.expand();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
