import { usePersistedState } from '../../utils/usePersistedState';

export type NavigationView = {
  /** tilted map */
  is3d: boolean;
  /** north on the top instead of the direction of travel */
  isNorthUp: boolean;
};

export const useNavigationView = () => {
  const [is3d, setIs3d] = usePersistedState('directions.navigation3d', true);
  const [isNorthUp, setIsNorthUp] = usePersistedState(
    'directions.navigationNorthUp',
    false,
  );
  return { is3d, setIs3d, isNorthUp, setIsNorthUp };
};
