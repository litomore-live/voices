import { createRoot, hydrateRoot } from 'react-dom/client';
import voices from 'picker-catalog';
import { App } from './App';
import './styles.css';

const root = document.getElementById('root')!;
const app = <App voices={voices} />;

if (root.hasChildNodes()) {
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}
