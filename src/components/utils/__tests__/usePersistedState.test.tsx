import { act, renderHook } from '@testing-library/react';
import { usePersistedState } from '../usePersistedState';

describe('usePersistedState', () => {
  beforeEach(() => window.localStorage.clear());

  it('reads, migrates and stores the value', () => {
    window.localStorage.setItem('key', '1');
    const { result } = renderHook(() =>
      usePersistedState('key', 0, (stored) => stored + 1),
    );
    expect(result.current[0]).toBe(2);
    expect(window.localStorage.getItem('key')).toBe('2');

    act(() => result.current[1](5));
    expect(result.current[0]).toBe(5);
    expect(window.localStorage.getItem('key')).toBe('5');
  });

  it('does not touch the storage without a key', () => {
    const migrate = jest.fn();
    const { result } = renderHook(() => usePersistedState(null, 0, migrate));
    act(() => result.current[1](5));

    expect(result.current[0]).toBe(5);
    expect(migrate).not.toHaveBeenCalled();
    expect(window.localStorage).toHaveLength(0);
  });
});
