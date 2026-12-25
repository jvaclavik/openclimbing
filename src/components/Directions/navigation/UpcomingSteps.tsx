import React from 'react';
import { t } from '../../../services/intl';
import { LonLat } from '../../../services/types';
import { CollapsibleCard } from '../CollapsibleCard';
import { Instructions } from '../Instructions';
import { getDistanceTo, Maneuver, Progress } from './track';

type Props = {
  maneuvers: Maneuver[];
  progress: Progress;
  isOpenByDefault: boolean;
  onSelect: (place: LonLat) => void;
};

/** Distances are from the user, not from the previous step. */
export const UpcomingSteps = (props: Props) => {
  const { maneuvers, progress, isOpenByDefault, onSelect } = props;
  const { nextIndex } = progress;

  return (
    <CollapsibleCard
      title={t('directions.result.steps')}
      count={maneuvers.length - nextIndex}
      storageKey="directions.navigationStepsOpen"
      isOpenByDefault={isOpenByDefault}
    >
      <Instructions
        steps={maneuvers.slice(nextIndex).map((maneuver) => ({
          sign: maneuver.sign,
          title: maneuver.street || maneuver.text,
          distance: getDistanceTo(progress, maneuver),
        }))}
        onSelect={(index) => onSelect(maneuvers[nextIndex + index].point)}
      />
    </CollapsibleCard>
  );
};
