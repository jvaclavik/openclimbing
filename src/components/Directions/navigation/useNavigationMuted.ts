import { usePersistedState } from '../../utils/usePersistedState';

export const useNavigationMuted = () =>
  usePersistedState('directions.navigationMuted', false);
