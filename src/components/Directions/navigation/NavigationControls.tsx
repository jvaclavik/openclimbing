import React from 'react';
import styled from '@emotion/styled';
import { Button, Stack, ToggleButton } from '@mui/material';
import CropFreeIcon from '@mui/icons-material/CropFree';
import ExploreIcon from '@mui/icons-material/Explore';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import { t } from '../../../services/intl';
import { stopSpeaking } from './speech';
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

type Props = {
  view: ReturnType<typeof useNavigationView>;
  muted: boolean;
  setMuted: (muted: boolean) => void;
  showOverview: () => void;
  following: boolean;
  recenter: () => void;
  isRow?: boolean;
};

export const NavigationControls = (props: Props) => {
  const { view, muted, setMuted, showOverview, isRow } = props;
  const { following, recenter } = props;
  const { is3d, setIs3d, isNorthUp, setIsNorthUp } = view;
  const direction = isRow ? 'row' : 'column';

  const toggleMuted = () => {
    if (!muted) stopSpeaking();
    setMuted(!muted);
  };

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
      {!following && (
        <Button
          variant="contained"
          startIcon={<MyLocationIcon />}
          onClick={recenter}
          sx={{
            order: isRow ? 1 : 0, // next to the others in both layouts
            height: 52,
            px: 2.5,
            borderRadius: '16px',
            boxShadow: 4,
          }}
        >
          {t('directions.navigation.recenter')}
        </Button>
      )}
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
          label={
            muted
              ? t('directions.navigation.unmute')
              : t('directions.navigation.mute')
          }
          onClick={toggleMuted}
        >
          {muted ? <VolumeOffIcon /> : <VolumeUpIcon />}
        </Control>
      </Box>
    </Stack>
  );
};
