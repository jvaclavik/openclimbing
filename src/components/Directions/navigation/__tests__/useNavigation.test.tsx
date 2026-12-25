import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { handleRouting } from '../../routing/handleRouting';
import { RoutingResult } from '../../routing/types';
import { speak } from '../speech';
import { useNavigation } from '../useNavigation';

const mockSetNavigating = jest.fn();
const mockShowToast = jest.fn();
const mockMoveTo = jest.fn();
let mockContext;
jest.mock('../../DirectionsContext', () => ({
  useDirectionsContext: () => mockContext,
}));
jest.mock('../../../utils/SnackbarContext', () => ({
  useSnackbar: () => ({ showToast: mockShowToast }),
}));
jest.mock('../../../utils/userSettings/UserSettingsContext', () => ({
  useUserSettingsContext: () => ({ userSettings: { isImperial: false } }),
}));
jest.mock('../../helpers', () => ({ toHumanDistance: (_, m) => `${m} m` }));
jest.mock('../../routing/handleRouting', () => ({ handleRouting: jest.fn() }));
jest.mock('../speech', () => ({ speak: jest.fn(), stopSpeaking: jest.fn() }));
jest.mock('../useFollowCamera', () => ({
  useFollowCamera: () => ({
    following: true,
    moveTo: mockMoveTo,
    turnTo: jest.fn(),
    recenter: jest.fn(),
  }),
}));

const createResult = (lon: number): RoutingResult => ({
  mode: 'car',
  points: [
    [lon, 50],
    [lon, 50.01],
    [lon, 50.02],
  ],
  time: 200,
  distance: 2224,
  totalAscent: 0,
  router: '',
  link: '',
  bbox: { w: 0, s: 0, e: 0, n: 0 },
  geojson: {
    type: 'LineString',
    coordinates: [
      [lon, 50],
      [lon, 50.01],
      [lon, 50.02],
    ],
  },
  instructions: [
    [0, 0, 1, 'Continue'],
    [5, 1, 2, 'Stop reached'],
    [4, 2, 2, 'Finish'],
  ].map(([sign, from, to, text]) => ({
    sign,
    text,
    interval: [from, to],
    time: 100_000,
    street_name: '',
    heading: 0,
    distance: 0,
  })) as RoutingResult['instructions'],
});

let sendPosition: (lon: number, lat: number) => Promise<void>;
let sendError: (code: number) => void;
const clearWatch = jest.fn();

const renderNavigation = () =>
  renderHook(() => {
    const [result, setResult] = useState(() => createResult(14));
    mockContext = { result, setResult, setNavigating: mockSetNavigating };
    return useNavigation(false, { is3d: true, isNorthUp: false });
  });

beforeEach(() => {
  jest.clearAllMocks();
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: {
      clearWatch,
      watchPosition: (onSuccess, onError) => {
        sendPosition = (longitude, latitude) =>
          act(async () =>
            onSuccess({
              coords: { longitude, latitude, accuracy: 5, speed: 10 },
            }),
          );
        sendError = (code) =>
          act(() => onError({ code, PERMISSION_DENIED: 1 }));
        return 7;
      },
    },
  });
});

describe('useNavigation', () => {
  it('guides along the route to the destination', async () => {
    const { result, unmount } = renderNavigation();
    expect(result.current.status).toBe('waiting');

    await sendPosition(14, 50.0075); // 278 m before the stop
    expect(result.current.status).toBe('onRoute');
    expect(result.current.progress.next.text).toBe('Stop reached');
    expect(speak).toHaveBeenCalledTimes(1);

    await sendPosition(14, 50.0096);
    expect(speak).toHaveBeenLastCalledWith('Stop reached');

    await sendPosition(14, 50.0199);
    expect(result.current.status).toBe('arrived');
    expect(handleRouting).not.toHaveBeenCalled();

    unmount();
    expect(clearWatch).toHaveBeenCalledWith(7);
  });

  it('finds a new route only after leaving the old one for good', async () => {
    jest.mocked(handleRouting).mockResolvedValue(createResult(14.01));
    const { result } = renderNavigation();
    await sendPosition(14, 50.011); // the stop is already visited
    await sendPosition(14.01, 50.012);
    await sendPosition(14.01, 50.012);
    expect(handleRouting).not.toHaveBeenCalled();

    await sendPosition(14.01, 50.012);
    expect(handleRouting).toHaveBeenCalledTimes(1);
    expect(handleRouting).toHaveBeenCalledWith(
      'car',
      [
        [14.01, 50.012],
        [14, 50.02],
      ],
      { fitMap: false },
    );

    await sendPosition(14.01, 50.012);
    expect(result.current.status).toBe('onRoute');
  });

  it('does not flood the router without a signal', async () => {
    jest.mocked(handleRouting).mockRejectedValue(new Error('offline'));
    const { result } = renderNavigation();
    for (let i = 0; i < 10; i++) await sendPosition(14.05, 50 + i / 1000);
    expect(handleRouting).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe('offRoute');
  });

  it('ends when the location is not allowed', () => {
    renderNavigation();
    sendError(3);
    expect(mockSetNavigating).not.toHaveBeenCalled();
    sendError(1);
    expect(mockSetNavigating).toHaveBeenCalledWith(false);
  });
});
