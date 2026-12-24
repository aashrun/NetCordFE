import { useEffect, useState } from 'react';
import {
  createTestingWorkspace, getMatch, listMatches, listTestingWorkspaces, runTestingWorkspace, saveTestingWorkspaceReview,
} from './api.js';

const NOTHING_SAID = { checks: {}, notes: '', decision: 'not_reviewed' };
const reviewKey = (matchId, stageId, experimentId = 'stage') => `netcord_lab_review:${matchId}:${stageId}:${experimentId}`;

// What a person has decided about the newest workspace: kept in the browser at once, and in the workspace when it is saved.
function useReview(matchId, stageId, workspace, onError, onSaved) {
  const [review, setReview] = useState(NOTHING_SAID);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!matchId) return setReview(NOTHING_SAID);
    if (workspace?.operatorReview) return setReview(workspace.operatorReview);
    try {
      const saved = window.localStorage.getItem(reviewKey(matchId, stageId, workspace?.experimentId));
      setReview(saved ? JSON.parse(saved) : NOTHING_SAID);
    } catch {
      setReview(NOTHING_SAID);
    }
    return undefined;
  }, [matchId, stageId, workspace?.experimentId, workspace?.operatorReview?.updatedAt]);

  const say = (next) => {
    setReview(next);
    if (matchId) window.localStorage.setItem(reviewKey(matchId, stageId, workspace?.experimentId), JSON.stringify(next));
  };
  const save = async () => {
    if (!matchId || !workspace) return;
    setSaving(true);
    onError(null);
    try {
      const saved = await saveTestingWorkspaceReview(matchId, stageId, workspace.experimentId, review);
      setReview(saved);
      onSaved({ ...workspace, operatorReview: saved });
    } catch (err) {
      onError(err.message);
    } finally {
      setSaving(false);
    }
  };
  return { review, say, reset: () => say(NOTHING_SAID), save, saving };
}

// Everything a page of the Lab works with: the matches, the one that is picked, and the workspaces of this stage for it.
export function useLab(stageId, wantedId) {
  const [matches, setMatches] = useState(null);
  const [match, setMatch] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [busy, setBusy] = useState(null);                 // 'create' | 'run'
  const [error, setError] = useState(null);

  const matchId = wantedId || matches?.[0]?.id || '';
  const workspace = workspaces[0] || null;                // the newest one

  useEffect(() => {
    listMatches().then(setMatches).catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!matchId) {
      setMatch(null);
      setWorkspaces([]);
      return;
    }
    setError(null);
    getMatch(matchId).then(setMatch).catch((err) => setError(err.message));
    listTestingWorkspaces(matchId, stageId).then(setWorkspaces).catch((err) => setError(err.message));
  }, [matchId, stageId]);

  const change = (updated) =>
    setWorkspaces((all) => all.map((one) => (one.experimentId === updated.experimentId ? updated : one)));
  const during = async (what, work) => {
    setBusy(what);
    setError(null);
    try {
      await work();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  };
  const create = () => matchId && during('create', async () => {
    const fresh = await createTestingWorkspace(matchId, stageId);
    setWorkspaces((all) => [fresh, ...all]);
  });
  const run = () => matchId && workspace && during('run', async () => change(await runTestingWorkspace(matchId, stageId, workspace.experimentId)));

  const decision = useReview(matchId, stageId, workspace, setError, change);
  return { matches, match, matchId, workspace, busy, error, setError, change, create, run, decision };
}
