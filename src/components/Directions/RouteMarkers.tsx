import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import ReactDOMServer from 'react-dom/server';
import { mapIdlePromise } from '../../services/mapStorage';
import { getDirectionsCoordsOption } from '../SearchBox/options/coords';
import { getOptionToLonLat } from '../SearchBox/getOptionToLonLat';
import { Option } from '../SearchBox/types';
import { useDirectionsContext } from './DirectionsContext';
import {
  LONG_PRESS_TOLERANCE,
  listenLongPress,
  ScreenPosition,
} from './listenLongPress';
import { PointMarker } from './PointMarker';
import { usePointsActions } from './useGetOnSubmit';
import { usePointMenu } from './usePointMenu';

const createElement = (index: number, isDestination: boolean) => {
  const element = document.createElement('div');
  element.innerHTML = ReactDOMServer.renderToStaticMarkup(
    <PointMarker index={index} isDestination={isDestination} isOnMap />,
  );
  element.style.cursor = 'grab';
  return element;
};

type Props = {
  point: Option;
  index: number;
  isDestination: boolean;
  isEditable: boolean;
  openMenu: (index: number, position: ScreenPosition) => void;
};

const RouteMarker = (props: Props) => {
  const { point, index, isDestination, isEditable, openMenu } = props;
  const { setPoint } = usePointsActions();
  const setPointRef = useRef(setPoint);
  setPointRef.current = setPoint;
  const [lon, lat] = getOptionToLonLat(point);

  useEffect(() => {
    let marker: maplibregl.Marker | undefined;
    let removed = false;
    let stopListening: (() => void) | undefined;
    mapIdlePromise.then((map) => {
      if (removed) return;
      const element = createElement(index, isDestination);
      marker = new maplibregl.Marker({
        draggable: isEditable,
        clickTolerance: LONG_PRESS_TOLERANCE,
        element,
        anchor: isDestination ? 'bottom' : 'center',
      })
        .setLngLat([lon, lat])
        .addTo(map);
      marker.on('dragend', () => {
        setPointRef.current(
          index,
          getDirectionsCoordsOption(marker.getLngLat().toArray()),
        );
      });
      if (!isEditable) return;
      stopListening = listenLongPress(element, (position) => {
        marker.remove().addTo(map); // ends the drag which has been prepared
        openMenu(index, position);
      });
    });
    return () => {
      removed = true;
      stopListening?.();
      marker?.remove();
    };
  }, [index, isDestination, isEditable, lat, lon, openMenu]);

  return null;
};

export const RouteMarkers = () => {
  const { points, navigating } = useDirectionsContext();
  const { openMenu, menu } = usePointMenu();
  return (
    <>
      {points.map((point, index) =>
        point ? (
          <RouteMarker
            key={index}
            point={point}
            index={index}
            isDestination={index === points.length - 1}
            isEditable={!navigating}
            openMenu={openMenu}
          />
        ) : null,
      )}
      {menu}
    </>
  );
};
