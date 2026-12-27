import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

// Yangi versiya chiqqandan keyin eski sahifa bo'lagi topilmasa, bir marta qayta yuklanadi
window.addEventListener('vite:preloadError', (event) => {
  try {
    const last = Number(sessionStorage.getItem('filolog_reload_at') || 0);
    if (Date.now() - last < 30_000) return;
    sessionStorage.setItem('filolog_reload_at', String(Date.now()));
  } catch {
    return;
  }
  event.preventDefault();
  window.location.reload();
});
