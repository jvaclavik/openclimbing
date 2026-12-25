import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import {
  handleRouting,
  setRouteLook,
  showRoute,
} from '../../routing/handleRouting';
import { RoutingResult } from '../../routing/types';
import { playChime } from '../chime';
import { speak } from '../speech';
import { useNavigation } from '../useNavigation';
import { NavigationSound } from '../useNavigationSound';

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
jest.mock('../../routing/handleRouting', () => ({
  handleRouting: jest.fn(),
  setRouteLook: jest.fn(),
  showRoute: jest.fn(),
}));
jest.mock('../speech', () => ({ speak: jest.fn(), stopSpeaking: jest.fn() }));
jest.mock('../chime', () => ({ playChime: jest.fn() }));
jest.mock('../useFollowCamera', () => ({
  useFollowCamera: () => ({
    following: true,
    moveTo: mockMoveTo,
    turnTo: jest.fn(),
    recenter: jest.fn(),
  }),
}));

const createResult = (lon: number, middleSign = 5): RoutingResult => ({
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
    [middleSign, 1, 2, 'Stop reached'],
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

const renderNavigation = (
  initialSound: NavigationSound = 'voice',
  middleSign?: number,
) =>
  renderHook(
    ({ sound }) => {
      const [result, setResult] = useState(() => createResult(14, middleSign));
      mockContext = { result, setResult, setNavigating: mockSetNavigating };
      return useNavigation(sound, { is3d: true, isNorthUp: false });
    },
    { initialProps: { sound: initialSound } },
  );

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
      { fitMap: false, signal: expect.any(AbortSignal) },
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

  it('tries again after a while without moving when a reroute failed', async () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
    jest.mocked(handleRouting).mockRejectedValue(new Error('offline'));
    renderNavigation();
    await sendPosition(14.05, 50);
    now.mockReturnValue(1_016_000);
    await sendPosition(14.05, 50);
    expect(handleRouting).toHaveBeenCalledTimes(2);
    now.mockRestore();
  });

  it('returns the planned route at the end', async () => {
    jest.mocked(handleRouting).mockResolvedValue(createResult(14.05));
    const { result } = renderNavigation();
    const planned = mockContext.result;
    await sendPosition(14.05, 50.001);
    expect(mockContext.result).not.toBe(planned);

    act(() => result.current.end());
    expect(mockContext.result).toBe(planned);
    expect(showRoute).toHaveBeenCalledWith(planned);
    expect(mockSetNavigating).toHaveBeenCalledWith(false);
  });

  it.each(['end', 'unmount', 'return'])(
    'cancels a pending reroute on %s',
    async (reason) => {
      jest.mocked(handleRouting).mockReturnValue(new Promise(() => {}));
      const { result, unmount } = renderNavigation();
      await sendPosition(14.05, 50.001);
      const { signal } = jest.mocked(handleRouting).mock.calls[0][2];
      expect(signal.aborted).toBe(false);

      if (reason === 'end') act(() => result.current.end());
      if (reason === 'unmount') unmount();
      if (reason === 'return') await sendPosition(14, 50.001);
      expect(signal.aborted).toBe(true);
    },
  );

  it('says the turn after unmuting', async () => {
    const { result, rerender } = renderNavigation('off');
    await sendPosition(14, 50.0096);
    expect(speak).not.toHaveBeenCalled();
    rerender({ sound: 'voice' });
    act(() => result.current.sayNext());
    expect(speak).toHaveBeenLastCalledWith('directions.navigation.in_distance');
    await sendPosition(14, 50.0097);
    expect(speak).toHaveBeenLastCalledWith('Stop reached');
  });

  it('only chimes once before a turn', async () => {
    const { result } = renderNavigation('chime', 2);
    await sendPosition(14, 50.0075); // 278 m before the turn
    expect(playChime).not.toHaveBeenCalled();
    await sendPosition(14, 50.0092);
    await sendPosition(14, 50.0096);
    expect(playChime).toHaveBeenCalledTimes(1);

    await sendPosition(14, 50.0199);
    expect(result.current.status).toBe('arrived');
    expect(playChime).toHaveBeenCalledTimes(1);
    expect(speak).not.toHaveBeenCalled();
  });

  it.each(['voice', 'off'] as const)(
    'does not chime with %s',
    async (sound) => {
      renderNavigation(sound, 2);
      await sendPosition(14, 50.0096);
      expect(playChime).not.toHaveBeenCalled();
    },
  );

  it('does not chime before a stop', async () => {
    renderNavigation('chime');
    await sendPosition(14, 50.0096);
    expect(playChime).not.toHaveBeenCalled();
  });

  it('warns once after a minute of a wrong way', async () => {
    let time = 1_000_000;
    const now = jest.spyOn(Date, 'now').mockImplementation(() => time);
    jest.mocked(handleRouting).mockRejectedValue(new Error('offline'));
    renderNavigation('chime');
    await sendPosition(14, 50.001);
    expect(setRouteLook).toHaveBeenLastCalledWith({ isWrongWay: false });

    for (let i = 0; i < 12; i++) {
      time += 5000;
      await sendPosition(14.05, 50 + i / 1000);
    }
    // the first two positions might have been only inaccurate
    expect(setRouteLook).toHaveBeenLastCalledWith({ isWrongWay: true });
    expect(playChime).not.toHaveBeenCalled();

    for (let i = 0; i < 6; i++) {
      time += 5000;
      await sendPosition(14.05, 50.012 + i / 1000);
    }
    expect(playChime).toHaveBeenCalledTimes(1);
    expect(playChime).toHaveBeenCalledWith(3);
    now.mockRestore();
  });

  it('does not arrive on a parallel road', async () => {
    const { result } = renderNavigation();
    await sendPosition(14.0006, 50.02); // 43 m from the destination
    expect(result.current.status).toBe('onRoute');
  });
});
