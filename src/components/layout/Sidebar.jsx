import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Clapperboard,
  Users,
  TrendingUp,
  ChevronsLeft,
  Database,
  HelpCircle,
  LogOut,
  ChevronDown,
  FlaskConical,
} from 'lucide-react';
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from '../ui/tooltip.jsx';
import { Avatar, AvatarFallback } from '../ui/avatar.jsx';
import { Badge } from '../ui/badge.jsx';
import { cn } from '../../lib/utils.js';
import { useAccount } from '../../lib/account.jsx';
import LogoutButton from '../../auth/LogoutButton.jsx';
import { isAuth0Configured } from '../../auth/auth0Settings.js';
import { PIPELINE_STAGES } from '../../lib/testingStages.js';

function NavItem({ to, label, icon: Icon, collapsed, end }) {
  const link = (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'relative flex h-[38px] w-full items-center gap-2.5 overflow-hidden rounded-md px-2.5 text-left text-[12.5px] transition-colors',
          collapsed && 'justify-center px-0',
          isActive
            ? 'bg-brand-subtle font-semibold text-foreground'
            : 'font-medium text-foreground/75 hover:bg-surface hover:text-foreground dark:text-muted-foreground dark:hover:bg-white/[0.07] dark:hover:text-white'
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute bottom-2 left-0 top-2 w-[5px] rounded-r-md bg-brand" />}
          <span className="pointer-events-none flex items-center justify-center">
            <Icon
              className={cn(
                'h-4 w-4 shrink-0',
                isActive ? 'text-foreground' : 'text-foreground/65 dark:text-muted-foreground'
              )}
            />
          </span>
          {!collapsed && <span className="truncate">{label}</span>}
        </>
      )}
    </NavLink>
  );

  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

function FooterItem({ label, icon: Icon, collapsed, trailing }) {
  const content = (
    <button
      type="button"
      aria-label={trailing ? `${label} ${trailing}` : label}
      className={cn(
        'flex h-9 w-full items-center gap-2.5 rounded-md bg-transparent px-2.5 text-[12.5px] font-medium text-foreground/70 transition-colors hover:bg-surface hover:text-foreground dark:text-muted-foreground dark:hover:bg-white/[0.07] dark:hover:text-white',
        collapsed && 'justify-center px-0'
      )}
    >
      <span className="pointer-events-none flex items-center justify-center">
        <Icon className="h-4 w-4 shrink-0" />
      </span>
      {!collapsed && (
        <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
          <span className="truncate">{label}</span>
          {trailing && <span className="text-[10px] text-muted-foreground">{trailing}</span>}
        </span>
      )}
    </button>
  );

  if (!collapsed) return content;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{content}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const testingActive = location.pathname.startsWith('/testing');
  const [testingOpen, setTestingOpen] = useState(testingActive);
  const { account } = useAccount();

  useEffect(() => {
    if (testingActive) setTestingOpen(true);
  }, [testingActive]);

  const isAcademy = account?.type === 'academy';
  const selfPlayer = !isAcademy ? account?.players?.[0] : null;

  const primaryNav = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/matches', label: 'Matches', icon: Clapperboard },
  ];
  const progressNav = isAcademy
    ? [{ to: '/players', label: 'Players', icon: Users }]
    : selfPlayer
      ? [{ to: `/players/${selfPlayer.id}`, label: 'My progress', icon: TrendingUp }]
      : [];

  const initials = (account?.name || 'NC')
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <TooltipProvider delayDuration={150}>
      <aside
        className={cn(
          'flex h-screen shrink-0 select-none flex-col bg-background transition-[width] duration-200 ease-in-out dark:bg-black',
          collapsed ? 'w-[72px]' : 'w-[248px]'
        )}
      >
        <div
          className={cn(
            'flex h-20 items-center px-3',
            collapsed && 'justify-center px-0'
          )}
        >
          <div className={cn('flex items-center gap-2', collapsed && 'justify-center')}>
            <img
              src={collapsed ? '/NetCord-Favicon.png' : '/NetCord-Logo.png'}
              alt="NetCord"
              className={cn(
                'shrink-0 object-contain',
                collapsed ? 'h-11 w-11' : 'h-[70px] w-[164px]'
              )}
            />
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="ml-auto flex h-7 w-7 items-center justify-center rounded-md text-foreground/75 transition-colors hover:bg-surface hover:text-foreground dark:text-muted-foreground dark:hover:bg-white/[0.07] dark:hover:text-white"
              aria-label="Collapse sidebar"
            >
              <ChevronsLeft className="pointer-events-none h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center px-2 py-2">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-foreground/75 transition-colors hover:bg-surface hover:text-foreground dark:text-muted-foreground dark:hover:bg-white/[0.07] dark:hover:text-white"
              aria-label="Expand sidebar"
            >
              <ChevronsLeft className="pointer-events-none h-4 w-4 rotate-180" />
            </button>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto pb-3">
          {!collapsed && (
            <div className="mono-label px-4 pb-1 pt-4 text-muted-foreground">Film room</div>
          )}

          <nav
            className={cn(
              'flex flex-col gap-1 px-2',
              collapsed ? 'pt-2' : 'pt-1'
            )}
          >
            {primaryNav.map((item) => (
              <NavItem key={item.to} {...item} collapsed={collapsed} />
            ))}
          </nav>

          {progressNav.length > 0 && !collapsed && (
            <div className="mono-label px-4 pb-1 pt-5 text-muted-foreground">Training</div>
          )}
          {progressNav.length > 0 && (
            <nav className={cn('flex flex-col gap-1 px-2', collapsed && 'pt-2')}>
              {progressNav.map((item) => (
                <NavItem key={item.to} {...item} collapsed={collapsed} />
              ))}
            </nav>
          )}

          {!collapsed && (
            <div className="mono-label px-4 pb-1 pt-5 text-muted-foreground">Temporary</div>
          )}
          <nav className={cn('px-2', collapsed && 'pt-2')}>
            <button
              type="button"
              onClick={() => {
                if (collapsed) {
                  navigate('/testing/1');
                  return;
                }
                setTestingOpen((open) => !open);
                if (!testingActive) navigate('/testing/1');
              }}
              className={cn(
                'relative flex h-[38px] w-full items-center gap-2.5 overflow-hidden rounded-md px-2.5 text-left text-[12.5px] transition-colors',
                collapsed && 'justify-center px-0',
                testingActive
                  ? 'bg-brand-subtle font-semibold text-foreground'
                  : 'font-medium text-foreground/75 hover:bg-surface hover:text-foreground dark:text-muted-foreground dark:hover:bg-white/[0.07] dark:hover:text-white'
              )}
              aria-expanded={testingOpen}
            >
              {testingActive && <span className="absolute bottom-2 left-0 top-2 w-[5px] rounded-r-md bg-brand" />}
              <FlaskConical className="h-4 w-4 shrink-0" />
              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1 truncate">Testing</span>
                  <span className="rounded bg-warning-subtle px-1.5 py-0.5 text-[8px] font-bold uppercase text-warning">Temp</span>
                  <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', testingOpen && 'rotate-180')} />
                </>
              )}
            </button>

            {!collapsed && testingOpen && (
              <div className="ml-[17px] mt-1 border-l border-border pl-2">
                {PIPELINE_STAGES.map((stage) => (
                  <NavLink
                    key={stage.id}
                    to={`/testing/${stage.id}${location.search}`}
                    className={({ isActive }) => cn(
                      'relative flex min-h-8 items-center gap-2 rounded-r-md px-2 py-1.5 text-[11.5px] font-medium text-muted-foreground transition-colors hover:bg-surface hover:text-foreground',
                      isActive && 'bg-surface text-foreground'
                    )}
                  >
                    {({ isActive }) => (
                      <>
                        <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full bg-border', isActive && 'bg-brand')} />
                        <span className="w-4 shrink-0 font-mono text-[9px] text-muted-foreground">0{stage.id}</span>
                        <span className="truncate">{stage.navLabel}</span>
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            )}
          </nav>
        </div>

        {!collapsed && (
          <div className="mx-3 mt-2 rounded-lg bg-surface/70 p-2.5 dark:bg-white/[0.04]">
            <div className="flex items-center justify-between px-0.5">
              <span className="mono-label text-muted-foreground">Workspace</span>
              <span className="rounded bg-brand-subtle px-1.5 py-0.5 text-[9px] font-bold uppercase text-brand-subtle-foreground">
                {isAcademy ? 'Academy' : 'Solo'}
              </span>
            </div>
            <div className="mt-2 truncate text-[12px] font-semibold text-foreground">
              {account?.name || 'NetCord'}
            </div>
          </div>
        )}

        <div className={cn('p-2.5', collapsed && 'flex justify-center px-0')}>
          <div className="mb-2 flex flex-col gap-1">
            <FooterItem label="Data room" icon={Database} collapsed={collapsed} trailing="Local" />
            <FooterItem label="Support" icon={HelpCircle} collapsed={collapsed} />
          </div>
        </div>

        <div className={cn('p-3 pt-0', collapsed && 'flex justify-center px-0')}>
          <div className={cn('flex items-center gap-2 rounded-md p-2', collapsed && 'justify-center p-0')}>
            <Avatar className="h-8 w-8 ring-2 ring-brand/10">
              <AvatarFallback className="bg-brand text-[11px] font-bold text-brand-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium text-foreground">
                  {account?.name}
                </span>
                <Badge variant="outline" className="mono-label mt-0.5 w-fit px-1.5 py-0">
                  {isAcademy ? 'Academy' : 'Individual'}
                </Badge>
              </div>
            )}
            {isAuth0Configured && !collapsed && (
              <LogoutButton
                variant="ghost"
                size="icon"
                aria-label="Log out"
                className="ml-auto h-8 w-8 shrink-0 text-muted-foreground hover:bg-surface hover:text-foreground"
              >
                <LogOut className="h-4 w-4" />
              </LogoutButton>
            )}
          </div>
        </div>
      </aside>
    </TooltipProvider>
  );
}
