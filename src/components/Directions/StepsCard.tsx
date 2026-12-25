import React from 'react';
import styled from '@emotion/styled';
import { Box, Collapse } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { t } from '../../services/intl';
import { getGlobalMap } from '../../services/mapStorage';
import { usePersistedState } from '../utils/usePersistedState';
import { Card } from './Card';
import { useDirectionsContext } from './DirectionsContext';
import { Instructions } from './Instructions';

const STEP_ZOOM = 17;

const Toggle = styled.button`
  all: unset;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 14px 16px;
  border-radius: 16px;
  font-size: 17px;
  font-weight: 700;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.palette.primary.main};
    outline-offset: -2px;
  }
`;

const Count = styled.span`
  flex: 1;
  font-weight: 400;
  font-size: 15px;
  color: ${({ theme }) => theme.palette.text.secondary};
`;

type Props = {
  /** horizontal shift of the shown place, when a panel covers the map */
  offsetX: number;
  onSelect?: () => void;
};

export const StepsCard = ({ offsetX, onSelect }: Props) => {
  const { result } = useDirectionsContext();
  const [isOpen, setIsOpen] = usePersistedState('directions.stepsOpen', true);
  const { instructions, geojson } = result;
  if (!instructions?.length) return null;

  const showStep = (index: number) => {
    const { coordinates } = geojson as GeoJSON.LineString;
    const [lon, lat] = coordinates[instructions[index].interval[0]];
    getGlobalMap()?.flyTo({
      center: [lon, lat],
      zoom: STEP_ZOOM,
      offset: [offsetX, 0],
    });
    onSelect?.();
  };

  return (
    <Card $padding="0">
      <Toggle
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        {t('directions.result.steps')}
        <Count>{instructions.length}</Count>
        <ExpandMoreIcon
          sx={{
            transform: isOpen ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.2s',
          }}
        />
      </Toggle>
      <Collapse in={isOpen} timeout={200} unmountOnExit>
        <Box sx={{ px: 1, pb: 1 }}>
          <Instructions
            steps={instructions.map((instruction) => ({
              sign: instruction.sign,
              title: instruction.street_name || instruction.text,
              distance: instruction.distance,
            }))}
            onSelect={showStep}
          />
        </Box>
      </Collapse>
    </Card>
  );
};
