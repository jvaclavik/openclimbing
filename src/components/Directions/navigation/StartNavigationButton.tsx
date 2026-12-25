import { Button } from '@mui/material';
import NavigationIcon from '@mui/icons-material/Navigation';
import { requestCompassPermission } from '../../../services/compass/compass';
import { t } from '../../../services/intl';
import { useDirectionsContext } from '../DirectionsContext';
import { speak } from './speech';
import { useNavigationMuted } from './useNavigationMuted';

export const StartNavigationButton = () => {
  const { result, loading, setNavigating } = useDirectionsContext();
  const [muted] = useNavigationMuted();

  if (!result?.instructions?.length) return null;

  const handleClick = () => {
    // iOS allows both only when started by a user gesture
    requestCompassPermission();
    if (!muted) speak(result.instructions[0].text);
    setNavigating(true);
  };

  return (
    <Button
      variant="contained"
      startIcon={<NavigationIcon />}
      onClick={handleClick}
      disabled={loading} // the shown route is going to be replaced
      sx={{ borderRadius: '14px', px: 2.5, height: 46, flexShrink: 0 }}
    >
      {t('directions.navigation.start')}
    </Button>
  );
};
