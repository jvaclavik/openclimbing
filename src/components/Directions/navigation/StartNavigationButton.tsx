import { Button } from '@mui/material';
import NavigationIcon from '@mui/icons-material/Navigation';
import { requestCompassPermission } from '../../../services/compass/compass';
import { t } from '../../../services/intl';
import { useDirectionsContext } from '../DirectionsContext';
import { unlockChime } from './chime';
import { speak } from './speech';
import { useNavigationSound } from './useNavigationSound';

export const StartNavigationButton = () => {
  const { result, loading, setNavigating } = useDirectionsContext();
  const [sound] = useNavigationSound();

  if (!result?.instructions?.length) return null;

  const handleClick = () => {
    // iOS allows all of them only when started by a user gesture
    requestCompassPermission();
    if (sound === 'voice') speak(result.instructions[0].text);
    if (sound === 'chime') unlockChime()?.catch(() => {});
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
