import { Dispatch, SetStateAction, useEffect, useState } from 'react';
import { getLocalStorageItem } from '../../services/localStorageItem';

const getStoredValue = (storageKey: string) =>
  JSON.parse(getLocalStorageItem(storageKey) ?? 'null');

const isStorageBlocked = (error: unknown) =>
  error instanceof DOMException && error.name === 'SecurityError';

const storeValue = <T>(storageKey: string | null, value: T) => {
  if (storageKey === null) return;

  try {
    window?.localStorage.setItem(storageKey, JSON.stringify(value));
  } catch (error) {
    if (!isStorageBlocked(error)) throw error;
  }
};

/** With `storageKey: null` nothing is read or stored (see Embed). */
export const usePersistedState = <T>(
  storageKey: string | null,
  init: T,
  migrate?: (stored: T) => T,
): [T, Dispatch<SetStateAction<T>>] => {
  const [value, setStateValue] = useState<T>(init);

  useEffect(() => {
    if (storageKey === null) return;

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
