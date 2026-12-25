import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import ReactDOMServer from 'react-dom/server';
import { mapIdlePromise } from '../../services/mapStorage';
import { getDirectionsCoordsOption } from '../SearchBox/options/coords';
import { getOptionToLonLat } from '../SearchBox/getOptionToLonLat';
import { Option } from '../SearchBox/types';
import { useDirectionsContext } from './DirectionsContext';
import { AlphabeticalMarker } from './TextMarker';
import { usePointsActions } from './useGetOnSubmit';

const createElement = (index: number) => {
  const element = document.createElement('div');
  element.innerHTML = ReactDOMServer.renderToStaticMarkup(
    <AlphabeticalMarker index={index} hasShadow width={27} />,
  );
  return element;
};

type Props = { point: Option; index: number; draggable: boolean };

const RouteMarker = ({ point, index, draggable }: Props) => {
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
        element: createElement(index),
        offset: [0, -10],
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
  }, [draggable, index, lat, lon]);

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
            draggable={!navigating}
          />
        ) : null,
      )}
    </>
  );
};
