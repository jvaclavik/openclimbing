import { useEffect, useRef } from 'react';
import {
  consumeLoginDraft,
  registerLoginDraft,
} from '../../../../services/osm/auth/loginDrafts';
import { Setter } from '../../../../types';
import { ClimbingRoute, PathPoints } from '../types';

type ClimbingDraft = {
  paths: Record<string, ClimbingRoute['paths']>; // by route id
  protectionPointsByPhoto: Record<string, PathPoints>;
};

type Props = {
  isEditMode: boolean;
  routes: ClimbingRoute[];
  protectionPointsByPhoto: Record<string, PathPoints>;
  setRoutes: Setter<ClimbingRoute[]>;
  setProtectionPointsByPhoto: Setter<Record<string, PathPoints>>;
};

/**
 * Carries the drawn routes over the OSM login redirect. ClimbingCragDialog
 * turns the edit mode on when there is a draft to restore.
 */
export const useClimbingLoginDraft = ({
  isEditMode,
  routes,
  protectionPointsByPhoto,
  setRoutes,
  setProtectionPointsByPhoto,
}: Props) => {
  const collectRef = useRef<Parameters<typeof registerLoginDraft>[1]>();
  collectRef.current = () => {
    if (!isEditMode) return undefined;
    const data: ClimbingDraft = {
      paths: Object.fromEntries(
        routes.filter(({ id }) => id).map(({ id, paths }) => [id, paths]),
      ),
      protectionPointsByPhoto,
    };
    return { data };
  };
  useEffect(
    () => registerLoginDraft('climbingRoutes', () => collectRef.current()),
    [],
  );

  // The original state is snapshotted when the edit mode starts, so the
  // restored drawing counts as unsaved edits and can be discarded.
  useEffect(() => {
    if (!isEditMode) return;
    const draft = consumeLoginDraft<ClimbingDraft>('climbingRoutes');
    if (!draft) return;
    setRoutes((prev) =>
      prev.map((route) =>
        draft.paths[route.id]
          ? { ...route, paths: draft.paths[route.id] }
          : route,
      ),
    );
    setProtectionPointsByPhoto(draft.protectionPointsByPhoto);
  }, [isEditMode, setProtectionPointsByPhoto, setRoutes]);
};
