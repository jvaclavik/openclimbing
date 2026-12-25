import React, { useEffect, useState } from 'react';
import { useMapStateContext, View } from '../utils/MapStateContext';
import { abortFetch } from '../../services/fetch';
import {
  GEOCODER_ABORTABLE_QUEUE,
  fetchGeocoderOptions,
  debounceGeocoderOrReject,
  GeocoderAborted,
  GeocoderDebounced,
} from './options/geocoder';
import { getOverpassOptions } from './options/overpass';
import { getPresetOptions } from './options/preset';
import { Option } from './types';
import { getOsmOptions } from './options/osm';
import { getCoordsOption } from './options/coords';
import { getTilesOption } from './options/tiles';
import {
  CLIMBING_SEARCH_ABORTABLE_QUEUE,
  fetchClimbingSearchOptions,
} from './options/climbing';
import { getSortedSections } from './separators';

const getMatchedOptions = (inputValue: string) => {
  if (inputValue === '') {
    return [];
  }

  const coordOptions = getCoordsOption(inputValue);
  if (coordOptions.length) {
    return coordOptions;
  }

  const tilesOptions = getTilesOption(inputValue);
  if (tilesOptions.length) {
    return tilesOptions;
  }

  const osmOptions = getOsmOptions(inputValue);
  if (osmOptions.length) {
    return osmOptions;
  }

  const overpassOptions = getOverpassOptions(inputValue);
  if (overpassOptions.length) {
    return overpassOptions;
  }
};

// one failing service (eg. Photon outage) must not hide results of the others
export const emptyOnFailure = async <T,>(
  promise: Promise<T[]>,
): Promise<T[]> => {
  try {
    return await promise;
  } catch (e) {
    if (e instanceof GeocoderAborted) {
      throw e;
    }
    console.warn('Search service failed:', e); // eslint-disable-line no-console
    return [];
  }
};

export const getFirstOption = async (query: string, view: View) => {
  const options = getMatchedOptions(query);
  if (options && options.length > 0) {
    return options[0];
  }

  const { firstTwoPresets } = await getPresetOptions(query);
  if (firstTwoPresets.length > 0) {
    return firstTwoPresets[0];
  }

  const geocoderOptions = await emptyOnFailure(
    fetchGeocoderOptions(query, view, undefined),
  );
  if (geocoderOptions.length > 0) {
    return geocoderOptions[0];
  }
};

export const useGetOptions = (
  inputValue: string,
  valueRef: React.MutableRefObject<string>,
) => {
  const { view } = useMapStateContext();
  const [options, setOptions] = useState<Option[]>([]);

  useEffect(() => {
    (async () => {
      try {
        abortFetch(GEOCODER_ABORTABLE_QUEUE);
        abortFetch(CLIMBING_SEARCH_ABORTABLE_QUEUE);

        const options = getMatchedOptions(inputValue);
        if (options) {
          setOptions(options);
          return;
        }

        const { firstTwoPresets, restPresets } =
          await getPresetOptions(inputValue);
        // loader is first, because climbing results will appear above presets
        setOptions([{ type: 'loader' }, ...firstTwoPresets]);

        await debounceGeocoderOrReject(400);
        const geocoderPromise = emptyOnFailure(
          fetchGeocoderOptions(inputValue, view),
        );
        geocoderPromise.catch(() => {}); // it may be aborted before we await it
        const climbingOptions = await emptyOnFailure(
          fetchClimbingSearchOptions(inputValue, view),
        );

        if (inputValue !== valueRef.current) {
          return; // This blocks rendering of old result, when user already changed input
        }

        setOptions(
          getSortedSections({
            climbingOptions,
            firstTwoPresets,
            geocoderOptions: [{ type: 'loader' }],
            restPresets: [],
          }),
        );

        const geocoderOptions = await geocoderPromise;
        if (inputValue !== valueRef.current) {
          return;
        }

        setOptions(
          getSortedSections({
            climbingOptions,
            firstTwoPresets,
            geocoderOptions,
            restPresets,
          }),
        );
      } catch (e) {
        if (e instanceof GeocoderDebounced || e instanceof GeocoderAborted) {
          return;
        }
        throw e;
      }
    })();

    // We don't want to re-send the request on change of View
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputValue]);

  return options;
};
