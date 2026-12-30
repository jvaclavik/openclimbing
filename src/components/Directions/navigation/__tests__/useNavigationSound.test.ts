import { renderHook } from '@testing-library/react';
import { getNextSound, useNavigationSound } from '../useNavigationSound';

const KEY = 'directions.navigationMuted';

describe('useNavigationSound', () => {
  beforeEach(() => localStorage.clear());

  it('goes round all sounds', () => {
    expect(getNextSound('voice')).toBe('chime');
    expect(getNextSound('chime')).toBe('off');
    expect(getNextSound('off')).toBe('voice');
  });

  it.each([
    [null, 'off'],
    ['true', 'off'],
    ['false', 'voice'],
    ['"chime"', 'chime'],
  ])('reads stored %s as %s', (stored, expected) => {
    if (stored) localStorage.setItem(KEY, stored);
    const { result } = renderHook(() => useNavigationSound());
    expect(result.current[0]).toBe(expected);
  });
});
