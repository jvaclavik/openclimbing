import { usePersistedState } from '../../utils/usePersistedState';

const SOUNDS = ['voice', 'chime', 'off'] as const;

/** `chime` is only a soft beep before a turn */
export type NavigationSound = (typeof SOUNDS)[number];

/** It used to be only a boolean, whether the voice is muted. */
const migrate = (stored: NavigationSound | boolean): NavigationSound => {
  if (typeof stored === 'boolean') return stored ? 'off' : 'voice';
  return stored;
};

export const getNextSound = (sound: NavigationSound) =>
  SOUNDS[(SOUNDS.indexOf(sound) + 1) % SOUNDS.length];

/** Silent until the user turns a sound on, the choice is remembered. */
export const useNavigationSound = () =>
  usePersistedState<NavigationSound>(
    'directions.navigationMuted',
    'off',
    migrate,
  );
