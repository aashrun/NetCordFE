import { isAuth0Configured } from '../auth/auth0Settings.js';

let authTokenGetter = null;
let authClaimsGetter = null;
let authLogout = null;

export function setupAuth({ getAccessTokenSilently, getIdTokenClaims, logout } = {}) {
  authTokenGetter = getAccessTokenSilently || null;
  authClaimsGetter = getIdTokenClaims || null;
  authLogout = logout || null;
}

function normalizeError(body, fallback) {
  if (!body) return fallback;
  if (typeof body.error === 'string') return body.error;
  if (body.error?.message) return body.error.message;
  return fallback;
}

const parseJson = async (res) => {
  const text = await res.text();
  return text ? JSON.parse(text) : null;
};

const sendToLogin = async () => {
  if (!isAuth0Configured || typeof window === 'undefined') return;
  if (window.location.pathname === '/login') return;
  try {
    await authLogout?.({ openUrl: false });
  } catch {
    // Best-effort local logout before returning to the hosted login entry.
  }
  window.location.replace('/login');
};

function readDevUserEmail() {
  if (typeof window === 'undefined') return 'dev@netcord.local';

  const params = new URLSearchParams(window.location.search);
  const queryEmail = params.get('devUser');
  const storedEmail = window.localStorage.getItem('netcord_dev_user_email');
  const email = (queryEmail || storedEmail || 'dev@netcord.local').trim().toLowerCase();

  if (queryEmail && email) {
    window.localStorage.setItem('netcord_dev_user_email', email);
  }

  return email || 'dev@netcord.local';
}

async function authHeaders() {
  const headers = {};

  if (!isAuth0Configured) {
    headers['x-dev-user-email'] = readDevUserEmail();
    return headers;
  }

  if (authTokenGetter) {
    const token = await authTokenGetter();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  if (authClaimsGetter) {
    const claims = await authClaimsGetter();
    if (claims?.__raw) headers['x-auth0-id-token'] = claims.__raw;
  }

  return headers;
}

async function apiFetch(path, options = {}, { nullable404 = false } = {}) {
  const headers = {
    ...(await authHeaders()),
    ...(options.headers || {}),
  };

  const res = await fetch(path, { ...options, headers });
  if (nullable404 && res.status === 404) return null;

  if (res.status === 401) {
    await sendToLogin();
  }

  if (!res.ok) {
    const body = await parseJson(res).catch(() => null);
    throw new Error(normalizeError(body, res.statusText));
  }

  return parseJson(res);
}

export const getAccount = () => apiFetch('/api/account', {}, { nullable404: true });

export const submitOnboarding = (payload) =>
  apiFetch('/api/onboarding', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

export const listPlayers = () => apiFetch('/api/players');

export const createPlayer = (payload) =>
  apiFetch('/api/players', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

export const getPlayer = (id) => apiFetch(`/api/players/${id}`);

export const getProgress = (id) => apiFetch(`/api/players/${id}/progress`);

export const listMatches = (playerId) =>
  apiFetch(`/api/matches${playerId ? `?playerId=${playerId}` : ''}`);

export const getMatch = (id) => apiFetch(`/api/matches/${id}`);

export const uploadMatch = ({ file, title, playerId, playerSide, analysisSubject, focusLabel, quickTest }) => {
  const form = new FormData();
  form.append('video', file);
  form.append('playerId', playerId);
  if (title) form.append('title', title);
  if (playerSide) form.append('playerSide', playerSide);
  if (analysisSubject) form.append('analysisSubject', analysisSubject);
  if (focusLabel) form.append('focusLabel', focusLabel);
  if (quickTest) form.append('maxFrames', '300');
  return apiFetch('/api/matches', { method: 'POST', body: form });
};

export const saveCalibration = (matchId, corners) =>
  apiFetch(`/api/matches/${matchId}/calibration`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ corners }),
  });

export const deleteMatch = (id) => apiFetch(`/api/matches/${id}`, { method: 'DELETE' });

// Re-run the pipeline; autoCalibrate=true discards saved corners so the court is detected again.
export const reprocessMatch = (id, autoCalibrate = true) =>
  apiFetch(`/api/matches/${id}/reprocess`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ autoCalibrate }),
  });

export const correctRallyWinner = (matchId, rallyId, winner) =>
  apiFetch(`/api/matches/${matchId}/rallies/${rallyId}/winner`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ winner }),
  });

export const correctShotStroke = (matchId, rallyId, shotIdx, stroke) =>
  apiFetch(`/api/matches/${matchId}/rallies/${rallyId}/shots/${shotIdx}/stroke`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stroke }),
  });

export const getTrainingStatus = () => apiFetch('/api/training/strokes');

export const trainStrokeModel = () =>
  apiFetch('/api/training/strokes', { method: 'POST', headers: { 'Content-Type': 'application/json' } });

export const runPipelineEvaluation = (matchId, step = null) =>
  apiFetch(`/api/testing/matches/${matchId}/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ step }),
  });

export const listTestingWorkspaces = (matchId, stage) =>
  apiFetch(`/api/testing/matches/${matchId}/workspaces?stage=${stage}`);

export const createTestingWorkspace = (matchId, stage) =>
  apiFetch(`/api/testing/matches/${matchId}/workspaces`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stage }),
  });

export const saveTestingWorkspaceReview = (matchId, stage, experimentId, review) =>
  apiFetch(`/api/testing/matches/${matchId}/workspaces/${experimentId}/review?stage=${stage}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(review),
  });

export const saveTestingWorkspaceLabels = (matchId, stage, experimentId, labels) =>
  apiFetch(`/api/testing/matches/${matchId}/workspaces/${experimentId}/labels?stage=${stage}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(labels),
  });

export const runTestingWorkspace = (matchId, stage, experimentId) =>
  apiFetch(`/api/testing/matches/${matchId}/workspaces/${experimentId}/run?stage=${stage}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
