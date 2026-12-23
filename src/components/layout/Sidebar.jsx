import { Link, NavLink, useLocation } from 'react-router-dom';
import { Clapperboard, FlaskConical, House, LogOut, Plus, TrendingUp, Users } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import { ThemeToggle } from '../theme/ThemeToggle.jsx';
import Logo from '../Logo.jsx';
import LogoutButton from '../../auth/LogoutButton.jsx';
import { isAuth0Configured } from '../../auth/auth0Settings.js';
import { cn } from '../../lib/utils.js';
import { initials } from '../../lib/words.js';
import { useAccount } from '../../lib/account.jsx';

// `off` = never shown as the page we are on (adding a match lies under /matches).
function usePages() {
  const { account } = useAccount();
  const adding = useLocation().pathname === '/matches/new';
  const me = account?.type !== 'academy' ? account?.players?.[0] : null;
  return [
    { to: '/', label: 'Home', icon: House, end: true },
    { to: '/matches', label: 'Matches', icon: Clapperboard, off: adding },
    account?.type === 'academy'
      ? { to: '/players', label: 'Players', icon: Users }
      : me && { to: `/players/${me.id}`, label: 'Progress', icon: TrendingUp },
  ].filter(Boolean);
}

function Item({ to, label, icon: Icon, end, off }) {
  return (
    <NavLink
      to={to} end={end}
      className={({ isActive }) => cn(
        'flex h-11 items-center gap-3.5 rounded-lg px-3.5 text-base font-semibold transition-colors',
        isActive && !off ? 'bg-brand-subtle text-brand-subtle-foreground' : 'text-muted-foreground hover:bg-surface hover:text-foreground'
      )}
    >
      <Icon className="h-5 w-5 shrink-0" strokeWidth={2.1} /> {label}
    </NavLink>
  );
}

// Left side on a computer.
export default function Sidebar() {
  const { account } = useAccount();
  const pages = usePages();
  return (
    <aside className="hidden h-full w-[232px] shrink-0 select-none flex-col bg-background px-4 pb-4 dark:bg-black lg:flex print:hidden">
      <Link to="/" className="flex h-24 items-center px-1" aria-label="NetCord, to the home page">
        <Logo className="h-[68px] w-auto" />
      </Link>
      <Button asChild className="mb-6 h-11 rounded-full text-base"><Link to="/matches/new"><Plus /> Add a match</Link></Button>
      <nav className="flex flex-col gap-1" aria-label="Pages">
        {pages.map((p) => <Item key={p.to} {...p} />)}
      </nav>
      <div className="mt-auto">
        <NavLink
          to="/lab"
          className={({ isActive }) => cn('mb-3 flex h-9 items-center gap-3 rounded-lg px-3.5 text-sm font-medium', isActive ? 'text-foreground' : 'text-muted-foreground/80 hover:text-foreground')}
        >
          <FlaskConical className="h-4 w-4" /> Lab
        </NavLink>
        <div className="flex items-center gap-2.5 border-t border-border pt-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-[13px] font-bold text-brand-foreground">{initials(account?.name)}</span>
          <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-foreground">{account?.name}</span>
          <ThemeToggle />
          {isAuth0Configured && (
            <LogoutButton variant="ghost" size="icon" aria-label="Log out" className="h-8 w-8 text-muted-foreground"><LogOut className="h-4 w-4" /></LogoutButton>
          )}
        </div>
      </div>
    </aside>
  );
}

// On a phone: the logo on top, the pages within reach of the thumb.
export function TopBar() {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between bg-background px-4 dark:bg-black lg:hidden print:hidden">
      <Link to="/" aria-label="NetCord, to the home page"><Logo className="h-12 w-auto" /></Link>
      <div className="flex items-center gap-1">
        <ThemeToggle />
        {isAuth0Configured && (
          <LogoutButton variant="ghost" size="icon" aria-label="Log out" className="h-9 w-9 text-muted-foreground"><LogOut className="h-4 w-4" /></LogoutButton>
        )}
      </div>
    </header>
  );
}

export function BottomBar() {
  const pages = usePages();
  const [first, ...rest] = pages;
  const tab = ({ to, label, icon: Icon, end, off }) => (
    <NavLink
      key={to} to={to} end={end}
      className={({ isActive }) => cn('flex flex-1 flex-col items-center gap-1 py-2 text-xs font-semibold', isActive && !off ? 'text-brand-ink' : 'text-muted-foreground')}
    >
      <Icon className="h-6 w-6" strokeWidth={2} /> {label}
    </NavLink>
  );
  return (
    <nav className="absolute inset-x-0 bottom-0 z-10 flex border-t border-border bg-background pb-[env(safe-area-inset-bottom)] dark:bg-black lg:hidden print:hidden" aria-label="Pages">
      {tab(first)}
      {rest[0] && tab(rest[0])}
      {tab({ to: '/matches/new', label: 'Add', icon: Plus, end: true })}
      {rest[1] && tab(rest[1])}
    </nav>
  );
}
