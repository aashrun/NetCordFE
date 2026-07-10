import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getAccount } from './api.js';

const AccountContext = createContext(null);

export function AccountProvider({ children }) {
  const [account, setAccount] = useState(undefined); // undefined = loading, null = not onboarded

  const refresh = useCallback(
    () => getAccount().then(setAccount).catch(() => setAccount(null)),
    []
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <AccountContext.Provider value={{ account, refresh }}>
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccount must be used within AccountProvider');
  return ctx;
}
