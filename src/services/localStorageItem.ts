// Browsers may block the storage in third-party iframes (see Embed) – there
// even reading `window.localStorage` throws a SecurityError.
export const getLocalStorageItem = (key: string): string | null => {
  try {
    return global.window?.localStorage.getItem(key) ?? null;
  } catch {
    return null;
  }
};
