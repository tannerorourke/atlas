/**
 * Microsoft sign-in for a personal account: authorization code with PKCE, straight
 * from the browser, with permission for the app's own OneDrive folder and nothing
 * else. 'signIn' leaves the page; 'finishSignIn' runs on every load and picks up
 * the return.
 *
 * Runs in the browser, over https or on localhost.
 */

import { CLIENT_ID } from "./config.js";

const AUTHORITY = "https://login.microsoftonline.com/consumers/oauth2/v2.0";
const SCOPE = "Files.ReadWrite.AppFolder offline_access";
const TOKENS_KEY = "atlas.tokens";
const ATTEMPT_KEY = "atlas.signIn";
const EXPIRY_MARGIN_MS = 60_000;

let refreshing;

// -- the folder's address, so '/' and '/index.html' both match the one registered
const redirectUri = () => new URL(".", location.href).href;

const readTokens = () => JSON.parse(localStorage.getItem(TOKENS_KEY));

const base64Url = (bytes) =>
  btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");

const randomText = () => base64Url(crypto.getRandomValues(new Uint8Array(32)));

async function requestTokens(grant) {
  const response = await fetch(`${AUTHORITY}/token`, {
    method: "POST",
    body: new URLSearchParams({ client_id: CLIENT_ID, scope: SCOPE, ...grant }),
  });
  if (!response.ok) {
    const { error_description: reason } = await response.json().catch(() => ({}));
    throw Object.assign(new Error(reason ?? `Microsoft sign-in answered ${response.status}`), { status: response.status });
  }
  const { access_token: accessToken, refresh_token: refreshToken, expires_in: seconds } = await response.json();
  localStorage.setItem(
    TOKENS_KEY,
    JSON.stringify({ accessToken, refreshToken, expiresAt: Date.now() + seconds * 1000 }),
  );
  return accessToken;
}

async function refresh(refreshToken) {
  try {
    return await requestTokens({ grant_type: "refresh_token", refresh_token: refreshToken });
  } catch (error) {
    // -- 400 and 401 are refusals; an outage or a throttled request leaves the tokens good
    if (error.status === 400 || error.status === 401) signOut();
    throw error;
  }
}

export async function signIn() {
  const attempt = { state: randomText(), verifier: randomText() };
  sessionStorage.setItem(ATTEMPT_KEY, JSON.stringify(attempt));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(attempt.verifier));
  const query = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: "code",
    response_mode: "query",
    redirect_uri: redirectUri(),
    scope: SCOPE,
    state: attempt.state,
    code_challenge: base64Url(new Uint8Array(digest)),
    code_challenge_method: "S256",
  });
  location.assign(`${AUTHORITY}/authorize?${query}`);
}

// -- resolves to whether this load completed a sign-in; rejects when one was refused or cancelled
export async function finishSignIn() {
  const answer = new URLSearchParams(location.search);
  if (!answer.has("code") && !answer.has("error")) return false;
  const attempt = JSON.parse(sessionStorage.getItem(ATTEMPT_KEY));
  sessionStorage.removeItem(ATTEMPT_KEY);
  // -- a code works once, so a reload must not offer it again
  history.replaceState(null, "", redirectUri());

  if (answer.get("state") !== attempt?.state) throw new Error("This sign-in did not start in this tab");
  if (answer.has("error")) throw new Error(answer.get("error_description") ?? answer.get("error"));
  await requestTokens({
    grant_type: "authorization_code",
    code: answer.get("code"),
    redirect_uri: redirectUri(),
    code_verifier: attempt.verifier,
  });
  return true;
}

export async function accessToken() {
  const tokens = readTokens();
  if (!tokens) throw new Error("Not signed in");
  if (tokens.expiresAt - EXPIRY_MARGIN_MS > Date.now()) return tokens.accessToken;
  // -- each refresh replaces the refresh token, so calls made together share one
  refreshing ??= refresh(tokens.refreshToken).finally(() => (refreshing = undefined));
  return refreshing;
}

export const signedIn = () => readTokens() !== null;

export function signOut() {
  localStorage.removeItem(TOKENS_KEY);
}
