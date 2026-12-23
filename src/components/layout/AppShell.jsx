import { useEffect, useRef } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Sidebar, { BottomBar, TopBar } from './Sidebar.jsx';
import { Loading } from '../shared.jsx';
import { useAccount } from '../../lib/account.jsx';

export default function AppShell() {
  const { account } = useAccount();
  const { pathname } = useLocation();
  const scroller = useRef(null);
  useEffect(() => { scroller.current?.scrollTo(0, 0); }, [pathname]);

  if (account === undefined) return <div className="h-screen bg-background pt-[30vh]"><Loading /></div>;
  if (account === null) return <Navigate to="/onboarding" replace />;

  return (
    <div data-shell className="flex h-dvh w-screen overflow-hidden bg-background text-foreground">
      <Sidebar />
      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-surface">
        <TopBar />
        <div ref={scroller} data-scroll className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1180px] px-5 pb-28 pt-6 sm:px-8 lg:px-12 lg:pb-20 lg:pt-12 print:max-w-none print:p-0">
            <Outlet />
          </div>
        </div>
        <BottomBar />
      </main>
    </div>
  );
}
