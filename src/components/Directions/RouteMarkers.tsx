import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import ReactDOMServer from 'react-dom/server';
import { mapIdlePromise } from '../../services/mapStorage';
import { getDirectionsCoordsOption } from '../SearchBox/options/coords';
import { getOptionToLonLat } from '../SearchBox/getOptionToLonLat';
import { Option } from '../SearchBox/types';
import { useDirectionsContext } from './DirectionsContext';
import { PointMarker } from './PointMarker';
import { usePointsActions } from './useGetOnSubmit';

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
  draggable: boolean;
};

const RouteMarker = ({ point, index, isDestination, draggable }: Props) => {
  const { setPoint } = usePointsActions();
  const setPointRef = useRef(setPoint);
  setPointRef.current = setPoint;
  const [lon, lat] = getOptionToLonLat(point);

  useEffect(() => {
    let marker: maplibregl.Marker | undefined;
    let removed = false;
    mapIdlePromise.then((map) => {
      if (removed) return;
      marker = new maplibregl.Marker({
        draggable,
        element: createElement(index, isDestination),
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
    });
    return () => {
      removed = true;
      marker?.remove();
    };
  }, [draggable, index, isDestination, lat, lon]);

  return null;
};

export const RouteMarkers = () => {
  const { points, navigating } = useDirectionsContext();
  return (
    <>
      {points.map((point, index) =>
        point ? (
          <RouteMarker
            key={index}
            point={point}
            index={index}
            isDestination={index === points.length - 1}
            draggable={!navigating}
          />
        ) : null,
      )}
    </>
  );
};
