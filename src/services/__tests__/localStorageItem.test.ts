import { getLocalStorageItem } from '../localStorageItem';

describe('getLocalStorageItem', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    window.localStorage.clear();
  });

  it('reads the value', () => {
    window.localStorage.setItem('key', 'value');
    expect(getLocalStorageItem('key')).toBe('value');
    expect(getLocalStorageItem('missing')).toBeNull();
  });

  it('returns null when the storage is blocked', () => {
    jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access is denied', 'SecurityError');
    });
    expect(getLocalStorageItem('key')).toBeNull();
  });
});
