import { useEffect, useState } from 'react';
import { QUARTER_PEEK_PX, Snap } from './drawerSnap';

/**
 * Stacking for map chrome:
 *   hamburger overlays   1600  (dialogs/menus opened from inside the hamburger)
 *   hamburger            1500
 *   bottom-right raised  1300  (layers panel open – button must stay on top)
 *   drawer / layers      1200
 *   bottom-right default 1100  (under the feature/page drawer)
 */
export const BOTTOM_RIGHT_Z_DEFAULT = 1100;
export const BOTTOM_RIGHT_Z_RAISED = 1300;
export const LAYERS_DRAWER_Z = 1200;
export const HAMBURGER_DRAWER_Z = 1500;
export const HAMBURGER_OVERLAY_Z = 1600;

/** Bottom-right buttons: layers and controls of the active overlays */
export const MAP_BUTTONS_CLASS = 'map-buttons';
/** Logo, legend and attribution */
export const MAP_CREDITS_CLASS = 'map-credits';
export const MAPTILER_LOGO_CLASS = 'maptiler-logo';
export const MAP_ATTRIBUTION_CLASS = 'map-attribution';
export const MAP_LEGEND_CLASS = 'map-legend';

type ChromeState = {
  layersOpen: boolean;
  drawerPeek: boolean;
  /** visible part of the collapsed drawer in px */
  drawerPeekHeight: number;
  drawerSnap: Snap | null;
};

type Listener = (state: ChromeState) => void;

const listeners = new Set<Listener>();
const state: ChromeState = {
  layersOpen: false,
  drawerPeek: false,
  drawerPeekHeight: QUARTER_PEEK_PX,
  drawerSnap: null,
};

const emit = () => {
  listeners.forEach((listener) => listener({ ...state }));
};

export const setLayersPanelOpen = (open: boolean) => {
  if (state.layersOpen === open) return;
  state.layersOpen = open;
  emit();
};

/** Current mobile sheet snap; null when no drawer is mounted. */
export const setDrawerSnap = (
  snap: Snap | null,
  peekHeight = QUARTER_PEEK_PX,
) => {
  const peek = snap === 'quarter';
  if (state.drawerSnap === snap && state.drawerPeekHeight === peekHeight) {
    return;
  }
  state.drawerSnap = snap;
  state.drawerPeek = peek;
  state.drawerPeekHeight = peekHeight;
  emit();
};

/** For code outside of React, eg. moving the map. */
export const getDrawerSnap = () => state.drawerSnap;

export const useMapChrome = () => {
  const [chrome, setChrome] = useState<ChromeState>(state);

  useEffect(() => {
    const listener: Listener = (next) => setChrome(next);
    listeners.add(listener);
    setChrome({ ...state });
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return chrome;
};
