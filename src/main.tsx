import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { setAIKey } from './utils/ai';

try {
  const key = import.meta.env.VITE_AGNES_API_KEY || '';
  if (key) setAIKey(key);
} catch {}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
