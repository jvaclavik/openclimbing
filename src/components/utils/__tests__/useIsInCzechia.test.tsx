import { renderHook, waitFor } from '@testing-library/react';
import { getCountryCode } from '../../../services/osm/getCountryCode';
import { useIsInCzechia } from '../useIsInCzechia';

let mockView = ['10', '50.08', '14.42'];
jest.mock('../MapStateContext', () => ({
  useMapStateContext: () => ({ view: mockView }),
}));
jest.mock('../../../services/osm/getCountryCode', () => ({
  getCountryCode: jest.fn(),
}));

const PRAGUE = ['10', '50.08', '14.42'];
const BASTEI = ['14', '50.962', '14.073']; // Germany, but inside the bbox
const VIENNA = ['10', '48.21', '16.37'];

const mockCountry = (code: string | null) =>
  (getCountryCode as jest.Mock).mockResolvedValue(code);

describe('useIsInCzechia', () => {
  beforeEach(() => jest.clearAllMocks());

  it('follows the map across the border', async () => {
    mockView = PRAGUE;
    mockCountry('cz');
    const { result, rerender } = renderHook(() => useIsInCzechia());
    await waitFor(() => expect(result.current).toBe(true));

    mockView = BASTEI;
    mockCountry('de');
    rerender();
    await waitFor(() => expect(result.current).toBe(false));
  });

  it('does not look up places far from Czechia', () => {
    mockView = VIENNA;
    const { result } = renderHook(() => useIsInCzechia());
    expect(result.current).toBe(false);
    expect(getCountryCode).not.toHaveBeenCalled();
  });

  it('relies on the bbox when the lookup fails', async () => {
    mockView = PRAGUE;
    mockCountry(null);
    const { result } = renderHook(() => useIsInCzechia());
    await waitFor(() => expect(result.current).toBe(true));
  });
});
