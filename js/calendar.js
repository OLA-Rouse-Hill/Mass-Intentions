// Google sign-in (in the browser, read-only) and Google Calendar API calls.
// Nothing is sent anywhere except Google; the access token lives only in memory.
import { CONFIG } from './config.js';
import { addDays } from './dates.js';

const SCOPE = 'https://www.googleapis.com/auth/calendar.readonly';
const API = 'https://www.googleapis.com/calendar/v3/';

let tokenClient = null;
let token = null;
let expiresAt = 0;

export const isConfigured = () => Boolean(CONFIG.googleClientId);
export const isSignedIn = () => Boolean(token) && Date.now() < expiresAt;

function waitForGoogle(timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const t0 = Date.now();
    (function poll() {
      if (window.google?.accounts?.oauth2) return resolve();
      if (Date.now() - t0 > timeoutMs)
        return reject(new Error('Could not load Google sign-in. Check the internet connection and try again.'));
      setTimeout(poll, 100);
    })();
  });
}

/** Opens Google's sign-in popup (must be called from a button click). */
export async function signIn() {
  if (!isConfigured()) throw new Error('Google sign-in has not been set up yet (see README → Setup).');
  await waitForGoogle();
  tokenClient ??= google.accounts.oauth2.initTokenClient({
    client_id: CONFIG.googleClientId,
    scope: SCOPE,
    callback: () => {},
  });
  return new Promise((resolve, reject) => {
    tokenClient.callback = (resp) => {
      if (resp.error) return reject(new Error(resp.error_description || resp.error));
      token = resp.access_token;
      expiresAt = Date.now() + (Number(resp.expires_in) - 60) * 1000;
      resolve();
    };
    tokenClient.error_callback = (err) =>
      reject(new Error(err?.type === 'popup_closed' ? 'Sign-in window was closed.' : err?.message || 'Sign-in failed.'));
    tokenClient.requestAccessToken({ prompt: '' });
  });
}

export function signOut() {
  if (token && window.google?.accounts?.oauth2) google.accounts.oauth2.revoke(token, () => {});
  token = null;
  expiresAt = 0;
}

async function call(path, params = {}, retried = false) {
  if (!isSignedIn()) await signIn();
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params)) if (v != null && v !== '') url.searchParams.set(k, v);
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 401 && !retried) {
    token = null;
    return call(path, params, true);
  }
  if (!res.ok) {
    let msg = '';
    try { msg = (await res.json()).error?.message; } catch { /* not JSON */ }
    if (res.status === 404) msg = 'That calendar was not found, or this Google account cannot see it.';
    throw new Error(msg || `Google Calendar returned an error (${res.status}).`);
  }
  return res.json();
}

async function allPages(path, params) {
  const items = [];
  let pageToken;
  let data;
  do {
    data = await call(path, { ...params, pageToken });
    items.push(...(data.items || []));
    pageToken = data.nextPageToken;
  } while (pageToken);
  return { items, timeZone: data.timeZone };
}

/** Calendars this account can see, primary first. */
export async function listCalendars() {
  const { items } = await allPages('users/me/calendarList', { maxResults: 250 });
  return items
    .map((c) => ({ id: c.id, name: c.summaryOverride || c.summary, primary: !!c.primary, timeZone: c.timeZone }))
    .sort((a, b) => (b.primary - a.primary) || a.name.localeCompare(b.name));
}

/**
 * Events between start and end dates (inclusive), with times expressed in the
 * calendar's own time zone. A day of padding is fetched either side; the parser
 * then keeps only events whose local date falls inside the range.
 */
export async function listEvents(calendarId, start, end, timeZone) {
  return allPages(`calendars/${encodeURIComponent(calendarId)}/events`, {
    timeMin: `${addDays(start, -1)}T00:00:00Z`,
    timeMax: `${addDays(end, 2)}T00:00:00Z`,
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: 2500,
    timeZone,
  });
}
