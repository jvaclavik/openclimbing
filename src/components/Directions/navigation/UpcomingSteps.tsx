import React from 'react';
import { getGlobalMap } from '../../../services/mapStorage';
import { useDirectionsContext } from '../DirectionsContext';
import { Instructions } from '../Instructions';
import { getDistanceTo, Maneuver, Progress } from './track';

type Props = { maneuvers: Maneuver[]; progress: Progress };

/** Distances are from the user, not from the previous step. */
export const UpcomingSteps = ({ maneuvers, progress }: Props) => {
  const { result } = useDirectionsContext();
  const { nextIndex } = progress;

  const showStep = (index: number) => {
    const { coordinates } = result.geojson as GeoJSON.LineString;
    const instruction = result.instructions[nextIndex + index];
    const [lon, lat] = coordinates[instruction.interval[0]];
    // as if the user moved the map, so the camera stops following them
    getGlobalMap()?.easeTo(
      { center: [lon, lat] },
      { originalEvent: new Event('click') },
    );
  };

  return (
    <Instructions
      steps={maneuvers.slice(nextIndex).map((maneuver) => ({
        sign: maneuver.sign,
        title: maneuver.street || maneuver.text,
        distance: getDistanceTo(progress, maneuver),
      }))}
      onSelect={showStep}
    />
  );
};
