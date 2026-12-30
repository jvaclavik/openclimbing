import React from 'react';
import { t } from '../../services/intl';
import { getGlobalMap } from '../../services/mapStorage';
import { CollapsibleCard } from './CollapsibleCard';
import { useDirectionsContext } from './DirectionsContext';
import { Instructions } from './Instructions';

const STEP_ZOOM = 17;

type Props = {
  /** horizontal shift of the shown place, when a panel covers the map */
  offsetX: number;
  onSelect?: () => void;
};

export const StepsCard = ({ offsetX, onSelect }: Props) => {
  const { result } = useDirectionsContext();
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
    <CollapsibleCard
      title={t('directions.result.steps')}
      count={instructions.length}
      storageKey="directions.stepsOpen"
      isOpenByDefault
    >
      <Instructions
        steps={instructions.map((instruction) => ({
          sign: instruction.sign,
          title: instruction.street_name || instruction.text,
          distance: instruction.distance,
        }))}
        onSelect={showStep}
      />
    </CollapsibleCard>
  );
};
