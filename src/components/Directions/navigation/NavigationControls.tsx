import React from 'react';
import styled from '@emotion/styled';
import { Button, Stack, ToggleButton } from '@mui/material';
import CropFreeIcon from '@mui/icons-material/CropFree';
import ExploreIcon from '@mui/icons-material/Explore';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import { t } from '../../../services/intl';
import { NavigationSound } from './useNavigationSound';
import { useNavigationView } from './useNavigationView';

const Box = styled(Stack)`
  padding: 4px;
  gap: 4px;
  border-radius: 16px;
  background: ${({ theme }) => theme.palette.background.paper};
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.25);
`;

const BoxButton = styled(ToggleButton)`
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 12px;
  font-weight: 800;
  font-size: 15px;
  color: ${({ theme }) => theme.palette.text.primary};

  &.Mui-selected,
  &.Mui-selected:hover {
    color: ${({ theme }) => theme.palette.primary.contrastText};
    background: ${({ theme }) => theme.palette.primary.main};
  }
`;

type ControlProps = {
  label: string;
  isSelected?: boolean;
  onClick: () => void;
  children: React.ReactNode;
};

const Control = (props: ControlProps) => {
  const { label, isSelected = false, onClick, children } = props;
  return (
    <BoxButton
      value={label}
      selected={isSelected}
      onChange={onClick}
      aria-label={label}
      title={label}
    >
      {children}
    </BoxButton>
  );
};

export const RecenterButton = ({ onClick }: { onClick: () => void }) => (
  <Button
    variant="contained"
    startIcon={<MyLocationIcon />}
    onClick={onClick}
    sx={{ height: 48, px: 2, borderRadius: '16px', boxShadow: 4 }}
  >
    {t('directions.navigation.recenter')}
  </Button>
);

const SOUND_ICONS: Record<NavigationSound, typeof VolumeUpIcon> = {
  voice: VolumeUpIcon,
  chime: NotificationsNoneIcon,
  off: VolumeOffIcon,
};

type Props = {
  view: ReturnType<typeof useNavigationView>;
  sound: NavigationSound;
  changeSound: () => void;
  showOverview: () => void;
  following: boolean;
  recenter: () => void;
  isRow?: boolean;
};

export const NavigationControls = (props: Props) => {
  const { view, sound, changeSound, showOverview, isRow } = props;
  const { following, recenter } = props;
  const { is3d, setIs3d, isNorthUp, setIsNorthUp } = view;
  const SoundIcon = SOUND_ICONS[sound];
  const direction = isRow ? 'row' : 'column';

  return (
    <Stack
      direction={direction}
      sx={{
        gap: 1.5,
        alignItems: isRow ? 'center' : 'flex-end',
        flexWrap: isRow ? 'wrap' : 'nowrap',
        pointerEvents: 'none', // the map can be moved next to the buttons
        '& > *': { pointerEvents: 'auto' },
      }}
    >
      <Box direction={direction}>
        <Control
          label={t('directions.navigation.view_3d')}
          isSelected={is3d}
          onClick={() => setIs3d(!is3d)}
        >
          3D
        </Control>
        <Control
          label={t('directions.navigation.north_up')}
          isSelected={isNorthUp}
          onClick={() => setIsNorthUp(!isNorthUp)}
        >
          <ExploreIcon />
        </Control>
      </Box>
      <Box direction={direction}>
        <Control
          label={t('directions.navigation.overview')}
          onClick={showOverview}
        >
          <CropFreeIcon />
        </Control>
        <Control
          label={t(`directions.navigation.sound_${sound}`)}
          onClick={changeSound}
        >
          <SoundIcon />
        </Control>
      </Box>
      {isRow && !following && <RecenterButton onClick={recenter} />}
    </Stack>
  );
};
