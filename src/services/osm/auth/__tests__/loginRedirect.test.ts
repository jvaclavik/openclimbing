/** @jest-environment jsdom */
import {
  consumeLoginDraft,
  hasLoginDraft,
  registerLoginDraft,
  saveLoginDrafts,
} from '../loginDrafts';
import { auth } from '../authFetch';
import { finishOsmLoginRedirect } from '../loginRedirect';

const CALLBACK = 'http://localhost/oauth-token.html';
const { url } = auth.options();

const returnFromOsm = (query: string) => {
  localStorage.setItem('osmOAuthCallbackUrl', `${CALLBACK}?${query}`);
  localStorage.setItem(`${url}oauth2_state`, 'abc');
  localStorage.setItem(`${url}oauth2_pkce_code_verifier`, 'verifier');
};

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/node/1#17/50/14');
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ access_token: 'token' }),
  });
});

describe('finishOsmLoginRedirect', () => {
  it('does nothing without a pending login', async () => {
    expect(await finishOsmLoginRedirect()).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('exchanges the code just once', async () => {
    returnFromOsm('code=xyz&state=abc');
    expect(await finishOsmLoginRedirect()).toBe(true);
    expect(auth.authenticated()).toBe(true);
    const { body } = jest.mocked(fetch).mock.calls[0][1];
    expect((body as URLSearchParams).get('code')).toBe('xyz');
    expect((body as URLSearchParams).get('code_verifier')).toBe('verifier');
    expect(await finishOsmLoginRedirect()).toBe(false);
  });

  it('rejects a foreign state', async () => {
    returnFromOsm('code=xyz&state=evil');
    await expect(finishOsmLoginRedirect()).rejects.toThrow('Invalid state');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('ignores a login denied by the user', async () => {
    returnFromOsm('error=access_denied&state=abc');
    expect(await finishOsmLoginRedirect()).toBe(false);
  });
});

describe('login drafts', () => {
  it('restores a draft once and only on the same path', () => {
    const unregister = registerLoginDraft('editDialog', () => ({
      data: { comment: 'x' },
      returnPath: '/50.1,14.2',
    }));
    expect(saveLoginDrafts()).toBe('http://localhost/50.1,14.2#17/50/14');
    unregister();

    expect(hasLoginDraft('editDialog')).toBe(false);
    window.history.replaceState(null, '', '/50.1,14.2');
    expect(consumeLoginDraft('editDialog')).toEqual({ comment: 'x' });
    expect(consumeLoginDraft('editDialog')).toBeUndefined();
  });
});
