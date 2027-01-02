import './styles/tokens.css';
import './styles/base.css';
import './styles/timeline.css';
import './styles/timeline_annotations.css';
import './styles/sticky_notes.css';
import './styles/overlays.css';
import './styles/draft_viewer.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Missing #root element');
}

createRoot(rootEl).render(<App />);
