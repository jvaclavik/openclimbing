import * as maplibregl from 'maplibre-gl';
import type { Map as MaplibreMap, MapMovementEvent } from 'maplibre-gl';

const BUTTON_CLASS = 'maplibregl-ctrl-geolocate';

/**
 * "Find my location" which flies to the user, but lets go of the camera as soon
 * as they move the map – the dot keeps updating, another click centers again.
 *
 * The original control ignores moves during a zoom animation, and its own
 * flight to the location is one. As the GPS sends a more accurate position
 * every second or so, the map kept jumping back.
 */
export class UserLocationControl extends maplibregl.GeolocateControl {
  constructor() {
    super({
      positionOptions: { enableHighAccuracy: true },
      fitBoundsOptions: { duration: 4000 },
      trackUserLocation: true,
    });
  }

  onAdd(map: MaplibreMap) {
    map.on('move', this.handleMove);
    return super.onAdd(map);
  }

  onRemove() {
    this._map?.off('move', this.handleMove);
    super.onRemove();
  }

  private handleMove = (event: MapMovementEvent) => {
    // only gestures and map buttons have it, not the flight to the location
    if (event.originalEvent) this.releaseCamera();
  };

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
