import { useSyncExternalStore } from 'react';
import type { ComponentProps, MouseEvent } from 'react';

const subscribe = (onChange: () => void) => {
  addEventListener('popstate', onChange);
  return () => removeEventListener('popstate', onChange);
};

/** The page now, like "/docs". */
export const usePath = () => useSyncExternalStore(subscribe, () => location.pathname.replace(/\/$/, '') || '/');

/** A link to another page of this site, without loading everything again. */
export function Link({ href, ...props }: ComponentProps<'a'> & { href: string }) {
  const go = (event: MouseEvent) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.pathname !== href) history.pushState(null, '', href);
    dispatchEvent(new PopStateEvent('popstate'));
    scrollTo({ top: 0, behavior: 'instant' });
  };
  return <a {...props} href={href} onClick={go} />;
}
