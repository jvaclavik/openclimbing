import { Button } from '@mui/material';
import NavigationIcon from '@mui/icons-material/Navigation';
import { t } from '../../../services/intl';
import { useDirectionsContext } from '../DirectionsContext';
import { speak } from './speech';
import { useNavigationMuted } from './useNavigationMuted';

export const StartNavigationButton = () => {
  const { result, setNavigating } = useDirectionsContext();
  const [muted] = useNavigationMuted();

  if (!result?.instructions?.length) return null;

  const handleClick = () => {
    // iOS allows speech only when it starts by a user gesture
    if (!muted) speak(result.instructions[0].text);
    setNavigating(true);
  };

  return (
    <Button
      variant="contained"
      fullWidth
      startIcon={<NavigationIcon />}
      onClick={handleClick}
      sx={{ my: 1 }}
    >
      {t('directions.navigation.start')}
    </Button>
  );
};
