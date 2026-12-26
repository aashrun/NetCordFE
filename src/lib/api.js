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

const send = (path, method, body) => apiFetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

// A player over all matches: the six skills, what changed, the plan (NetCordBE/Helpers/training).
export const getProgress = (id) => apiFetch(`/api/players/${id}/progress`);

// All players of an academy next to each other.
export const getBoard = () => apiFetch('/api/players/board');

// keys: what the coach wants trained; null: NetCord chooses. Both answer with the new plan.
export const choosePlan = (playerId, keys) => send(`/api/players/${playerId}/plan`, 'PUT', { keys });
export const tickPlan = (playerId, key, day, done) => send(`/api/players/${playerId}/plan/${key}/day`, 'POST', { day, done });

// { title, playedAt: 'YYYY-MM-DD' }: only what is in it changes
export const editMatch = (id, change) => send(`/api/matches/${id}`, 'PATCH', change);

export const listMatches = (playerId) =>
  apiFetch(`/api/matches${playerId ? `?playerId=${playerId}` : ''}`);

export const getMatch = (id) => apiFetch(`/api/matches/${id}`);

// One picture of the video, as an address the page can show.
export async function getFrame(id) {
  const res = await fetch(`/api/matches/${id}/frame`, { headers: await authHeaders() });
  if (!res.ok) throw new Error('The picture from the video could not be loaded.');
  return URL.createObjectURL(await res.blob());
}

// Sends the video. `onProgress` gets the share that has arrived (0-1); fetch
// cannot tell, so this one uses XMLHttpRequest. Returns { promise, cancel }.
export function uploadMatch({ file, title, playedAt, playerId, playerSide, pickedAt, analysisSubject, focusLabel, quickTest, score }, onProgress) {
  const form = new FormData();
  // the text fields first: the server can then refuse before the whole video is there
  form.append('playerId', playerId);
  if (title) form.append('title', title);
  if (playedAt) form.append('playedAt', playedAt);
  if (playerSide) form.append('playerSide', playerSide);
  if (pickedAt != null) form.append('pickedAt', String(pickedAt));
  if (analysisSubject) form.append('analysisSubject', analysisSubject);
  if (focusLabel) form.append('focusLabel', focusLabel);
  if (quickTest) form.append('maxFrames', '300');
  if (score) form.append('score', JSON.stringify(score));
  form.append('video', file);

  const xhr = new XMLHttpRequest();
  const promise = (async () => {
    const headers = await authHeaders();
    return new Promise((resolve, reject) => {
      xhr.open('POST', '/api/matches');
      Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
      xhr.onload = () => {
        let body = null;
        try { body = JSON.parse(xhr.responseText); } catch { /* an answer without text */ }
        if (xhr.status === 401) sendToLogin();
        if (xhr.status >= 200 && xhr.status < 300) resolve(body);
        else reject(new Error(normalizeError(body, xhr.status === 413 ? 'This video is too large.' : 'The video could not be sent. Please try again.')));
      };
      xhr.onerror = () => reject(new Error('The connection was lost while sending the video. Please try again.'));
      xhr.onabort = () => reject(Object.assign(new Error('Stopped.'), { stopped: true }));
      xhr.send(form);
    });
  })();
  return { promise, cancel: () => xhr.abort() };
}

export const saveCalibration = (matchId, corners) =>
  apiFetch(`/api/matches/${matchId}/calibration`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ corners }),
  });

export const deleteMatch = (id) => apiFetch(`/api/matches/${id}`, { method: 'DELETE' });

// Read the video again. analyzeOnly: people and shuttle stay as they were found, only what is worked
// out from them is done again; otherwise the court is looked for again, too.
export const reprocessMatch = (id, { analyzeOnly = false } = {}) =>
  apiFetch(`/api/matches/${id}/reprocess`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ analyzeOnly }),
  });

// What somebody knows about the score (lib/scoring.js); only what is in it changes.
export const tellScore = (matchId, score) =>
  apiFetch(`/api/matches/${matchId}/score`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(score),
  });

// The report for the other one of the two. playerSide: 'near' or 'far', where they stood when the match was put in.
export const switchPlayer = (matchId, playerSide) =>
  apiFetch(`/api/matches/${matchId}/player`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerSide }),
  });

// winner: 'near', 'far', 'none' (it was no point) or null (take back what was said)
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

// Links for people without an account (NetCordBE/Controllers/shareController.js). parts: what is shown next to the summary.
export const listShares = (playerId) => apiFetch(`/api/players/${playerId}/shares`);
export const createShare = (playerId, share) => send(`/api/players/${playerId}/shares`, 'POST', share);
export const changeShare = (playerId, id, parts) => send(`/api/players/${playerId}/shares/${id}`, 'PATCH', { parts });
export const deleteShare = (playerId, id) => apiFetch(`/api/players/${playerId}/shares/${id}`, { method: 'DELETE' });

// ... and what such a link opens. Nobody is signed in here.
async function openFetch(path, options) {
  const res = await fetch(path, options);
  const body = await parseJson(res).catch(() => null);
  if (!res.ok) throw new Error(normalizeError(body, 'This page could not be opened.'));
  return body;
}
export const getShared = (token) => openFetch(`/api/shared/${token}`);
export const getSharedMatch = (token, matchId) => openFetch(`/api/shared/${token}/matches/${matchId}`);
export const tickSharedPlan = (token, key, day, done) =>
  openFetch(`/api/shared/${token}/plan/${key}/day`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ day, done }) });
