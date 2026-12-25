import { usePersistedState } from '../../utils/usePersistedState';

/** Silent until the user turns the voice on, the choice is remembered. */
export const useNavigationMuted = () =>
  usePersistedState('directions.navigationMuted', true);
