import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/editorial.css';
import './styles/modules.css';
import './styles/editorial-v10.css';
import './styles/atlas-journey.css';
import './styles/portal-v15.css';
import './styles/sections-v16.css';
import './styles/editorial-pages-v17.css';
import { App } from './app/App';

if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
  void import('@oddbird/popover-polyfill');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
