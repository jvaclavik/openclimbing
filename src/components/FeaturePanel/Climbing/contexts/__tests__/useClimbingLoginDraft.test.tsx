/** @jest-environment jsdom */
import { act, renderHook } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { saveLoginDrafts } from '../../../../../services/osm/auth/loginDrafts';
import { ClimbingRoute, PathPoints } from '../../types';
import { useClimbingLoginDraft } from '../useClimbingLoginDraft';

const useEditor = () => {
  const [isEditMode, setIsEditMode] = useState(false);
  const [snapshot, setSnapshot] = useState<ClimbingRoute[]>(null);
  const [routes, setRoutes] = useState([
    { id: 'node/1', paths: {} },
    { id: 'node/2', paths: {} },
  ] as ClimbingRoute[]);
  const [protectionPointsByPhoto, setProtectionPointsByPhoto] = useState<
    Record<string, PathPoints>
  >({});
  useEffect(() => {
    if (isEditMode) setSnapshot(routes);
  }, [isEditMode]); // eslint-disable-line react-hooks/exhaustive-deps
  useClimbingLoginDraft({
    isEditMode,
    routes,
    protectionPointsByPhoto,
    setRoutes,
    setProtectionPointsByPhoto,
  });
  return { isEditMode, setIsEditMode, routes, setRoutes, snapshot };
};

it('restores the drawing on top of the original snapshot', () => {
  const paths = { 'a.jpg': [{ x: 1, y: 2, units: 'percentage' as const }] };
  const before = renderHook(() => useEditor());
  act(() => before.result.current.setIsEditMode(true));
  act(() =>
    before.result.current.setRoutes((prev) => [{ ...prev[0], paths }, prev[1]]),
  );
  saveLoginDrafts();
  before.unmount();

  const { result } = renderHook(() => useEditor());
  act(() => result.current.setIsEditMode(true));
  expect(result.current.routes[0].paths).toEqual(paths);
  expect(result.current.routes[1].paths).toEqual({});
  expect(result.current.snapshot[0].paths).toEqual({});
});
