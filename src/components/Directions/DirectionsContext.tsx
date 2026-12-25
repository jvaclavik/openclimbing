import React, { createContext, useContext, useRef, useState } from 'react';
import { Profile, RoutingResult } from './routing/types';
import { EMPTY_POINTS, Points } from './pointsHelpers';
import { Setter } from '../../types';

type DirectionsContextType = {
  loading: boolean;
  setLoading: Setter<boolean>;
  mode: Profile;
  setMode: Setter<Profile>;
  result: RoutingResult;
  setResult: Setter<RoutingResult>;
  points: Points;
  setPoints: Setter<Points>;
  /** input which gets the next click to the map */
  focusedIndexRef: React.MutableRefObject<number | null>;
  navigating: boolean;
  setNavigating: Setter<boolean>;
};

export const DirectionsContext =
  createContext<DirectionsContextType>(undefined);

export const DirectionsProvider: React.FC = ({ children }) => {
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<Profile>('car');
  const [result, setResult] = useState<RoutingResult>(null);
  const [points, setPoints] = useState<Points>(EMPTY_POINTS);
  const [navigating, setNavigating] = useState(false);

  const focusedIndexRef = useRef<number | null>(null);

  const value: DirectionsContextType = {
    loading,
    setLoading,
    mode,
    setMode,
    result,
    setResult,
    points,
    setPoints,
    focusedIndexRef,
    navigating,
    setNavigating,
  };
  return (
    <DirectionsContext.Provider value={value}>
      {children}
    </DirectionsContext.Provider>
  );
};

export const useDirectionsContext = () => {
  const context = useContext(DirectionsContext);
  if (!context) {
    throw new Error(
      'useDirectionsContext must be used within a DirectionsProvider',
    );
  }
  return context;
};
