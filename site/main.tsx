import '@fontsource-variable/fredoka';
import '@fontsource-variable/geist-mono';
import './styles.css';
import './pages.css';
import './menus.css';
import './window.css';
import './footer.css';
import { getMuted, playSound } from 'flourishes';
import { StrictMode, useEffect, useRef } from 'react';
import type { PointerEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { Docs } from './Docs.tsx';
import { Footer } from './Footer.tsx';
import { Hero } from './Hero.tsx';
import { Library } from './Library.tsx';
import { Nav } from './Nav.tsx';
import { LINE, NAME, capital } from './name.ts';
import { usePath } from './router.tsx';
import { startCounting } from './track.ts';

/** Every character you press goes pop, and the pages in the navbar tap. */
function pop(event: PointerEvent) {
  // Muted also means no buzzing
  if (getMuted()) return;
  const target = event.target as Element;
  if (target.closest('.mark')) playSound('pop', { force: 0.5 });
  else if (target.closest('.nav nav a')) playSound('tap', { force: 0.5 });
}

const PAGES: Record<string, { Page: () => React.ReactNode; title: string }> = {
  '/library': { Page: Library, title: `Library · ${capital(NAME)}` },
  '/docs': { Page: Docs, title: `Docs · ${capital(NAME)}` },
};
const HOME = { Page: Hero, title: `${capital(NAME)}: ${LINE}` };

function App() {
  const path = usePath();
  const { Page, title } = PAGES[path] ?? HOME;
  const main = useRef<HTMLElement>(null);
  const shown = useRef(path);
  useEffect(() => {
    document.title = title;
    if (shown.current === path) return;
    shown.current = path;
    // So a screen reader and the Tab key continue on the new page
    main.current?.focus({ preventScroll: true });
  }, [path, title]);
  return <div onPointerDown={pop}><Nav /><main ref={main} tabIndex={-1}><Page /></main>{path in PAGES && <Footer key={path} />}</div>;
}

startCounting();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
