import { useMapStateContext } from '../utils/MapStateContext';
import React, { useEffect, useRef, useState } from 'react';
import { abortFetch } from '../../services/fetch';
import {
  debounceGeocoderOrReject,
  fetchGeocoderOptions,
  GEOCODER_ABORTABLE_QUEUE,
  GeocoderAborted,
  GeocoderDebounced,
  useInputValueState,
} from '../SearchBox/options/geocoder';
import styled from '@emotion/styled';
import { Autocomplete, IconButton, TextField, Tooltip } from '@mui/material';
import { emptyOnFailure } from '../SearchBox/useGetOptions';
import { renderOptionFactory } from '../SearchBox/renderOptionFactory';
import { Option } from '../SearchBox/types';
import { getOptionLabel } from '../SearchBox/getOptionLabel';
import { t } from '../../services/intl';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import { DotLoader, useIsClient } from '../helpers';
import { useSnackbar } from '../utils/SnackbarContext';
import { getMyLocationOption, usePointsActions } from './useGetOnSubmit';
import { getMyLocation } from './geolocation';
import { useDirectionsContext } from './DirectionsContext';

const DotLoaderContainer = styled.div`
  font-size: 16px;
  right: 6px;
  top: -4px;
  position: relative;
`;

const StyledTextField = styled(TextField)`
  input::placeholder {
    font-size: 0.9rem;
  }
  && .MuiOutlinedInput-root {
    height: 40px;
    padding-right: 6px;
    border-radius: 10px;
    background: ${({ theme }) => theme.palette.background.paper};
  }
  .MuiOutlinedInput-notchedOutline {
    border-color: ${({ theme }) =>
      theme.palette.mode === 'dark'
        ? 'rgba(255, 255, 255, 0.16)'
        : 'rgba(0, 0, 0, 0.12)'};
  }
`;

const DirectionsInput = ({
  params,
  setInputValue,
  autocompleteRef,
  label,
  onFocus,
  onBlur,
  pointIndex,
  onOptionChange,
  hasValue,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const { slotProps, ...restParams } = params;
  const isClient = useIsClient();
  const { showToast } = useSnackbar();

  useEffect(() => {
    const ref = slotProps.input.ref;
    if (typeof ref === 'function') {
      ref(autocompleteRef.current);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };
  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    onFocus();
    e.target.select();
    setIsFocused(true);
  };
  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    onBlur(e);
    setIsFocused(false);
  };

  // points may be changed while the location is being found
  const onOptionChangeRef = useRef(onOptionChange);
  useEffect(() => {
    onOptionChangeRef.current = onOptionChange;
    return () => {
      onOptionChangeRef.current = undefined;
    };
  }, [onOptionChange]);

  const handleGetMyPosition = async () => {
    setIsLoading(true);
    try {
      const option = getMyLocationOption(await getMyLocation());
      onOptionChangeRef.current?.(null, option);
    } catch {
      showToast(t('directions.geolocation_error'), 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const showMyLocation = isClient && (isFocused || !hasValue || isLoading);

  return (
    <StyledTextField
      {...restParams} // eslint-disable-line react/jsx-props-no-spreading
      variant="outlined"
      size="small"
      fullWidth
      slotProps={{
        ...slotProps,
        input: {
          ...slotProps.input,
          endAdornment: showMyLocation ? (
            isLoading ? (
              <DotLoaderContainer>
                <DotLoader />
              </DotLoaderContainer>
            ) : (
              <Tooltip title={t('directions.get_my_location')}>
                <IconButton
                  size="small"
                  color="secondary"
                  aria-label={t('directions.get_my_location')}
                  onMouseDown={(e) => e.preventDefault()} // keep the focus
                  onClick={handleGetMyPosition}
                >
                  <MyLocationIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )
          ) : undefined,
          sx: { pr: 1.5 },
        },
      }}
      placeholder={label}
      onChange={onChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
    />
  );
};

// TODO: merge with useGetOptions
const useOptions = (
  inputValue: string,
  valueRef: React.MutableRefObject<string>,
  selectedValueRef: React.MutableRefObject<string | null>,
) => {
  const { view } = useMapStateContext();
  const [options, setOptions] = useState<Option[]>([]);

  useEffect(() => {
    (async () => {
      try {
        abortFetch(GEOCODER_ABORTABLE_QUEUE);

        // the label of the selected point was not typed, eg. "My location"
        if (inputValue === '' || inputValue === selectedValueRef.current) {
          setOptions([]);
          return;
        }

        await debounceGeocoderOrReject(400);
        const geocoderOptions = await emptyOnFailure(
          fetchGeocoderOptions(inputValue, view),
        );

        if (inputValue !== valueRef.current) {
          return; // This blocks rendering of old result, when user already changed input
        }

        setOptions(geocoderOptions);
      } catch (e) {
        if (e instanceof GeocoderDebounced || e instanceof GeocoderAborted) {
          return;
        }
        throw e;
      }
    })();
  }, [inputValue]); // eslint-disable-line react-hooks/exhaustive-deps

  return options;
};
const Row = styled.div`
  width: 100%;
`;

type Props = {
  label: string;
  value: Option;
  pointIndex: number;
};

export const DirectionsAutocomplete = ({ label, value, pointIndex }: Props) => {
  const autocompleteRef = useRef();
  const { inputValue, valueRef, setInputValue } = useInputValueState();
  const selectedOptionInputValue = useRef<string | null>(null);
  const { focusedIndexRef } = useDirectionsContext();
  const { setPoint } = usePointsActions();
  const options = useOptions(inputValue, valueRef, selectedOptionInputValue);

  const onChange = (_: unknown, option: Option) => {
    setInputValue(getOptionLabel(option));
    selectedOptionInputValue.current = getOptionLabel(option);
    focusedIndexRef.current = null;
    setPoint(pointIndex, option);
  };

  const handleFocus = () => {
    focusedIndexRef.current = pointIndex;
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const target = e.relatedTarget as Element | null;
    if (target?.classList.contains('maplibregl-canvas')) {
      return; // the user is going to pick this point in the map
    }
    focusedIndexRef.current = null;

    if ((selectedOptionInputValue.current ?? '') === inputValue) return;
    if (inputValue && options.length > 0) {
      onChange(null, options[0]);
    } else if (inputValue) {
      setInputValue(selectedOptionInputValue.current ?? '');
    } else {
      selectedOptionInputValue.current = '';
      setPoint(pointIndex, null);
    }
  };

  // react to external value changes
  useEffect(() => {
    const newLabel = value ? getOptionLabel(value) : '';
    if (newLabel !== selectedOptionInputValue.current) {
      setInputValue(newLabel);
      selectedOptionInputValue.current = newLabel;
    }
  }, [setInputValue, value]);

  return (
    <Row ref={autocompleteRef}>
      <Autocomplete
        inputValue={inputValue}
        options={options}
        value={null}
        filterOptions={(x) => x}
        getOptionLabel={getOptionLabel}
        getOptionKey={(option) => JSON.stringify(option)}
        getOptionDisabled={(option) => option.type === 'loader'}
        onChange={onChange}
        autoComplete
        noOptionsText=""
        disableClearable
        autoHighlight
        clearOnEscape
        renderInput={(params) => (
          <DirectionsInput
            params={params}
            setInputValue={setInputValue}
            autocompleteRef={autocompleteRef}
            label={label}
            onFocus={handleFocus}
            onBlur={handleBlur}
            pointIndex={pointIndex}
            onOptionChange={onChange}
            hasValue={value != null}
          />
        )}
        renderOption={renderOptionFactory(inputValue)}
      />
    </Row>
  );
};
