import React from 'react';
import { Stack } from '@mui/material';
import { useUserSettingsContext } from '../../utils/userSettings/UserSettingsContext';

const KMH = 3.6;
const MPH = 2.23694;

/** Current speed given in m/s */
export const Speed = ({ speed }: { speed: number | null }) => {
  const { isImperial } = useUserSettingsContext().userSettings;
  if (speed === null) return null;

  return (
    <Stack
      sx={{
        width: 60,
        height: 60,
        borderRadius: '16px',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1,
        boxShadow: 4,
        backgroundColor: 'background.paper',
        color: 'text.primary',
      }}
    >
      <strong style={{ fontSize: 24 }}>
        {Math.round(speed * (isImperial ? MPH : KMH))}
      </strong>
      <span style={{ fontSize: 11 }}>{isImperial ? 'mph' : 'km/h'}</span>
    </Stack>
  );
};
