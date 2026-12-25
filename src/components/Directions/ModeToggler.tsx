import { ToggleButton, ToggleButtonGroup } from '@mui/material';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import DirectionsBikeIcon from '@mui/icons-material/DirectionsBike';
import DirectionsWalkIcon from '@mui/icons-material/DirectionsWalk';
import React from 'react';
import styled from '@emotion/styled';
import { t } from '../../services/intl';
import { useMobileMode } from '../helpers';
import { convertHexToRgba } from '../utils/colorUtils';
import { Profile } from './routing/types';

const Group = styled(ToggleButtonGroup)`
  flex: 1;
  min-width: 0;
  padding: 3px;
  border-radius: 999px;
  background: ${({ theme }) =>
    convertHexToRgba(theme.palette.text.secondary, 0.12)};
` as typeof ToggleButtonGroup;

const Mode = styled(ToggleButton)`
  flex: 1;
  min-width: 0;
  gap: 6px;
  height: 34px;
  padding: 0 8px;
  border: 0;
  border-radius: 999px !important;
  text-transform: none;
  font-weight: 600;
  white-space: nowrap;
  color: ${({ theme }) => theme.palette.text.secondary};

  svg {
    font-size: 22px;
  }

  &.Mui-selected,
  &.Mui-selected:hover {
    color: ${({ theme }) => theme.palette.primary.main};
    background: ${({ theme }) => theme.palette.background.paper};
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);
  }
`;

const MODES = [
  ['car', DirectionsCarIcon],
  ['bike', DirectionsBikeIcon],
  ['walk', DirectionsWalkIcon],
] as const;

type Props = {
  value: Profile;
  onChange: (value: Profile) => void;
};

export const ModeToggler = ({ value, onChange }: Props) => {
  const isMobileMode = useMobileMode();
  return (
    <Group
      exclusive
      value={value}
      onChange={(_: unknown, mode: Profile | null) => {
        if (mode !== null) onChange(mode);
      }}
    >
      {MODES.map(([mode, Icon]) => (
        <Mode
          key={mode}
          value={mode}
          aria-label={t(`directions.mode.${mode}`)}
          title={t(`directions.mode.${mode}`)}
        >
          <Icon />
          {!isMobileMode && t(`directions.mode.${mode}`)}
        </Mode>
      ))}
    </Group>
  );
};
