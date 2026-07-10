import { Navigate, Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import { useAccount } from '../../lib/account.jsx';
import { ThemeToggle } from '../theme/ThemeToggle.jsx';

export default function AppShell() {
  const { account } = useAccount();

  if (account === undefined) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <span className="mono-label animate-pulse text-muted-foreground">Loading NetCord…</span>
      </div>
    );
  }
  if (account === null) return <Navigate to="/onboarding" replace />;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      <Sidebar />
      <main className="relative flex flex-1 flex-col overflow-hidden bg-surface">
        <header className="flex h-14 shrink-0 items-center justify-between px-5 lg:px-6">
          <div className="min-w-0">
            <div className="mono-label truncate text-muted-foreground">
              {account?.type === 'academy' ? 'Academy workspace' : 'Individual workspace'}
            </div>
          </div>
          <ThemeToggle />
        </header>
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-6xl px-5 pb-10 pt-4 sm:px-6 lg:px-8">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
