import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  ClimbingContext,
  useClimbingContext,
} from '../contexts/ClimbingContext';

type RouteGroupSelection = {
  /** select all pitches of a multi-pitch route; null clears it */
  selectRouteGroup: (routeNumbers: number[] | null) => void;
  isRouteGroupSelected: (routeNumbers: number[]) => boolean;
};

const RouteGroupContext = createContext<RouteGroupSelection>({
  selectRouteGroup: () => {},
  isRouteGroupSelected: () => false,
});

export const useRouteGroupSelection = () => useContext(RouteGroupContext);

/**
 * Lets the crag dialog select a whole multi-pitch route. The selected route
 * stays the first pitch (routeSelectedIndex); the other pitches are added to
 * isRouteSelected, so the list and the photo highlight all of them.
 * Selecting any other route clears the group.
 */
export const RouteGroupSelectionProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const climbing = useClimbingContext();
  const { routeSelectedIndex, isEditMode } = climbing;
  const [routeGroup, setRouteGroup] = useState<number[] | null>(null);
  const first = routeGroup ? Math.min(...routeGroup) : null;

  useEffect(() => {
    if (routeGroup && routeSelectedIndex !== first) setRouteGroup(null);
  }, [routeSelectedIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  const isGroupActive =
    !isEditMode && routeGroup !== null && routeSelectedIndex === first;

  const isRouteSelected = (index: number) =>
    routeSelectedIndex === index ||
    (isGroupActive && routeGroup.includes(index));

  const climbingValue = {
    ...climbing,
    isRouteSelected,
    isOtherRouteSelected: (index: number) =>
      routeSelectedIndex !== null && !isRouteSelected(index),
  };

  const groupValue: RouteGroupSelection = {
    selectRouteGroup: (routeNumbers) =>
      setRouteGroup(routeNumbers?.length ? routeNumbers : null),
    isRouteGroupSelected: (routeNumbers) =>
      isGroupActive && Math.min(...routeNumbers) === first,
  };

  return (
    <ClimbingContext.Provider value={climbingValue}>
      <RouteGroupContext.Provider value={groupValue}>
        {children}
      </RouteGroupContext.Provider>
    </ClimbingContext.Provider>
  );
};
