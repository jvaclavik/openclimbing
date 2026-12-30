import { auth } from './authFetch';
import { saveLoginDrafts } from './loginDrafts';

// both keys are also used in public/oauth-token.html
const RETURN_STORAGE_KEY = 'osmOAuthReturnUrl';
const CALLBACK_STORAGE_KEY = 'osmOAuthCallbackUrl';

/** Leaves the page, so the promise only ever rejects. */
export const redirectToOsmLogin = () =>
  new Promise<never>((_resolve, reject) => {
    window.localStorage.removeItem(CALLBACK_STORAGE_KEY);
    window.localStorage.setItem(RETURN_STORAGE_KEY, saveLoginDrafts());
    auth.authenticate((err: unknown) => {
      if (err) reject(err);
    });
  });

export const isOsmLoginPending = () =>
  !!window.localStorage.getItem(CALLBACK_STORAGE_KEY);

const takeItem = (key: string) => {
  const value = window.localStorage.getItem(key);
  window.localStorage.removeItem(key);
  return value;
};

/**
 * Exchanges the code stored by oauth-token.html for an access token.
 * Returns false when there is nothing to finish or the user denied the access.
 *
 * We can't use auth.bootstrapToken(), it needs the code in the current URL.
 */
export const finishOsmLoginRedirect = async (): Promise<boolean> => {
  const callbackUrl = takeItem(CALLBACK_STORAGE_KEY);
  if (!callbackUrl) return false;

  const { url, client_id, redirect_uri } = auth.options();
  const expectedState = takeItem(`${url}oauth2_state`);
  const codeVerifier = takeItem(`${url}oauth2_pkce_code_verifier`);

  const params = new URL(callbackUrl).searchParams;
  const error = params.get('error');
  if (error === 'access_denied') return false;
  if (error) throw new Error(params.get('error_description') ?? error);

  if (!expectedState || params.get('state') !== expectedState) {
    throw new Error('Invalid state');
  }

  const response = await fetch(`${url}/oauth2/token`, {
    method: 'POST',
    body: new URLSearchParams({
      client_id,
      redirect_uri,
      grant_type: 'authorization_code',
      code: params.get('code') ?? '',
      code_verifier: codeVerifier ?? '',
    }),
  });
  if (!response.ok) {
    throw new Error(`Token exchange failed: ${response.status}`);
  }

  const { access_token } = await response.json();
  auth.preauth({ access_token });
  return true;
};
