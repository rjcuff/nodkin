import { Ghost } from 'nodkin/ghosts';
import { GitHub, Sound, Theme } from './controls.tsx';
import { GITHUB, NAME } from './name.ts';
import { Link, usePath } from './router.tsx';

const PAGES = [['/library', 'Library'], ['/docs', 'Docs']] as const;

export function Nav() {
  const path = usePath();
  return (
    <header className="nav">
      <Link className="brand" href="/" aria-label={`${NAME}, home`}>
        <Ghost className="mark" name="boo" size={36} interactive label="" />
        <span className="lift">{NAME}</span>
      </Link>
      <nav aria-label="Pages">
        {PAGES.map(([href, title]) => <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}><span className="lift">{title}</span></Link>)}
      </nav>
      <div className="tools"><Sound /><GitHub href={GITHUB} /><Theme /></div>
    </header>
  );
}
