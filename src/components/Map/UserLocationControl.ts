import * as maplibregl from 'maplibre-gl';
import type {
  GeolocatePositionEvent,
  Map as MaplibreMap,
  MapMovementEvent,
} from 'maplibre-gl';
import {
  requestCompassPermission,
  subscribeCompass,
} from '../../services/compass/compass';
import { createHeadingArrow } from './createHeadingArrow';

const BUTTON_CLASS = 'maplibregl-ctrl-geolocate';
const DOT_RADIUS = 9;
const MIN_SPEED = 1.5; // m/s, the direction from GPS is random when standing

/**
 * "Find my location" which flies to the user, but lets go of the camera as soon
 * as they move the map – the dot keeps updating, another click centers again.
 *
 * The original control ignores moves during a zoom animation, and its own
 * flight to the location is one. As the GPS sends a more accurate position
 * every second or so, the map kept jumping back.
 *
 * The dot has an arrow in the direction from the compass, or from the movement
 * on devices without it.
 */
export class UserLocationControl extends maplibregl.GeolocateControl {
  private arrow?: maplibregl.Marker;
  private hasCompass = false;
  private unsubscribeCompass?: () => void;

  constructor() {
    super({
      positionOptions: { enableHighAccuracy: true },
      fitBoundsOptions: { duration: 4000 },
      trackUserLocation: true,
    });
    this.on('geolocate', this.handlePosition);
    this.on('trackuserlocationend', this.hideArrowWhenOff);
    this.on('error', this.hideArrowWhenOff);
  }

  onAdd(map: MaplibreMap) {
    map.on('move', this.handleMove);
    return super.onAdd(map);
  }

  trigger() {
    if (this._watchState === 'OFF') requestCompassPermission();
    return super.trigger();
  }

  onRemove() {
    this.hideArrow();
    this._map?.off('move', this.handleMove);
    super.onRemove();
  }

  private handleMove = (
    event: MapMovementEvent & { geolocateSource?: boolean },
  ) => {
    // own flight to the location
    if (event.geolocateSource) return;
    // a gesture, or an animation of someone else, eg. the navigation. Resizing
    // of the window has neither of those.
    if (event.originalEvent || this._map.isMoving()) this.releaseCamera();
  };

  private handlePosition = ({ coords }: GeolocatePositionEvent) => {
    if (!this._map || this._watchState === 'OFF') return;
    this.arrow ??= new maplibregl.Marker({
      element: createHeadingArrow('user-location-heading', DOT_RADIUS + 3),
      rotationAlignment: 'map',
      pitchAlignment: 'map',
    });
    this.arrow.setLngLat([coords.longitude, coords.latitude]);
    this.unsubscribeCompass ??= subscribeCompass((heading) => {
      this.hasCompass = true;
      this.showArrow(heading);
    });
    if (this.hasCompass) return;

    const isMoving = coords.speed >= MIN_SPEED;
    // when the user stops, the last direction stays
    if (isMoving && Number.isFinite(coords.heading)) {
      this.showArrow(coords.heading);
    }
  };

  private showArrow(heading: number) {
    this.arrow.setRotation(heading);
    if (!this.arrow.getElement().isConnected) this.arrow.addTo(this._map);
  }

  private hideArrowWhenOff = () => {
    // it "ends" also when the camera is released, but the dot stays
    if (this._watchState === 'OFF') this.hideArrow();
  };

  private hideArrow() {
    this.unsubscribeCompass?.();
    this.unsubscribeCompass = undefined;
    this.hasCompass = false;
    this.arrow?.remove();
  }

  private releaseCamera() {
    // while waiting for the first position, the click still has to be fulfilled
    if (this._watchState === 'ACTIVE_LOCK') {
      this._watchState = 'BACKGROUND';
      this.swapButtonClass('active', 'background');
    } else if (this._watchState === 'ACTIVE_ERROR' && this._lastKnownPosition) {
      this._watchState = 'BACKGROUND_ERROR';
      this.swapButtonClass('active-error', 'background-error');
    }
  }

  private swapButtonClass(from: string, to: string) {
    const { classList } = this._geolocateButton;
    classList.remove(`${BUTTON_CLASS}-${from}`);
    classList.add(`${BUTTON_CLASS}-${to}`);
  }
}
