import { createContext, useContext } from 'react';
import { tickPlan } from './api.js';

// What the person on this page may see and change. The owner of an account: everything. Somebody with a link (pages/Shared.jsx):
// the summary and the parts that were switched on for them. sees(part): is this part shown; matchPath(id): where a match is;
// tickPlan(playerId, key, day, done): ticks off an exercise and answers with the new plan.
const OWNER = { owner: true, sees: () => true, matchPath: (id) => `/matches/${id}`, tickPlan };
const Access = createContext(OWNER);

export const useAccess = () => useContext(Access);

export function GuestAccess({ parts, matchPath, tickPlan: tick, children }) {
  return <Access.Provider value={{ owner: false, sees: (part) => parts.includes(part), matchPath, tickPlan: tick }}>{children}</Access.Provider>;
}
