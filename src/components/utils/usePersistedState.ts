import { Dispatch, SetStateAction, useEffect, useState } from 'react';

// Browsers may block the storage in third-party iframes (see Embed) – there
// even reading `window.localStorage` throws a SecurityError.
const isStorageBlocked = (error: unknown) =>
  error instanceof DOMException && error.name === 'SecurityError';

const getStoredValue = (storageKey: string) => {
  try {
    return JSON.parse(
      global?.window?.localStorage.getItem(storageKey) ?? 'null',
    );
  } catch (error) {
    if (isStorageBlocked(error)) return null;
    throw error;
  }
};

const storeValue = <T>(storageKey: string, value: T) => {
  try {
    window?.localStorage.setItem(storageKey, JSON.stringify(value));
  } catch (error) {
    if (!isStorageBlocked(error)) throw error;
  }
};

export const usePersistedState = <T>(
  storageKey: string,
  init: T,
  migrate?: (stored: T) => T,
): [T, Dispatch<SetStateAction<T>>] => {
  const [value, setStateValue] = useState<T>(init);

  useEffect(() => {
    // we must set the localStorage value in useEffect to prevent hydration error
    const storedValue = getStoredValue(storageKey);
    if (storedValue != null) {
      const migrated = migrate ? migrate(storedValue) : storedValue;
      setStateValue(migrated);
      if (migrated !== storedValue) {
        storeValue(storageKey, migrated);
      }
    }
    // migrate is a stable module function when provided
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const setValue = (param: (prev: T) => T | T) => {
    if (typeof param === 'function') {
      setStateValue((current) => {
        const newValue = param(current);
        storeValue(storageKey, newValue);
        return newValue;
      });
    } else {
      storeValue(storageKey, param);
      setStateValue(param);
    }
  };
  return [value, setValue];
};
