import React, { useMemo, useState } from 'react';
import { Autocomplete } from '@mui/material';
import { renderOptionFactory } from './renderOptionFactory';
import { useGetOnSelected } from './useGetOnSelected';
import { useGetOnHighlight } from './useGetOnHighlight';
import { getOptionLabel } from './getOptionLabel';
import { useGetOptions } from './useGetOptions';
import { getRecentOptions } from './recentOptions';
import { OptionsPaper, OptionsPopper } from './optionsPopper';
import { AutocompleteProps } from '@mui/material/Autocomplete/Autocomplete';
import { Option } from './types';
import { renderInputFactory } from './renderInputFactory';
import { useHandleDirectQuery } from './useHandleDirectQuery';
import { Setter } from '../../types';
import {
  setUrlQuery,
  useHandleQuery,
  useInputValueWithUrl,
} from './useHandleQuery';
import { useFeatureContext } from '../utils/FeatureContext';

const AutocompleteConfigured = (
  props: AutocompleteProps<Option, false, true, true>,
) => (
  <Autocomplete
    value={null} // we need value=null to be able to select the same again (eg. fire same category search again)
    autoComplete
    disableClearable
    autoHighlight
    clearOnEscape
    slots={{ paper: OptionsPaper, popper: OptionsPopper }}
    {...props} // eslint-disable-line react/jsx-props-no-spreading
  />
);

type AutocompleteInputProps = {
  autocompleteRef: React.MutableRefObject<undefined>;
  setIsLoading: Setter<boolean>;
  autoFocus?: boolean;
};

export const AutocompleteInput: React.FC<AutocompleteInputProps> = ({
  autocompleteRef,
  setIsLoading,
  autoFocus,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const { inputValue, valueRef, setInputValue, lastSyncedValue } =
    useInputValueWithUrl();
  const searchOptions = useGetOptions(inputValue, valueRef);
  const isEmpty = inputValue === '';
  const recentOptions = useMemo(
    () => (isOpen && isEmpty ? getRecentOptions() : []),
    [isOpen, isEmpty],
  );
  const options = isEmpty ? recentOptions : searchOptions;
  const onHighlight = useGetOnHighlight();
  const onSelected = useGetOnSelected(setIsLoading);
  const { setPreview } = useFeatureContext();

  useHandleDirectQuery(onSelected, setInputValue, setIsLoading);
  useHandleQuery(setInputValue, setIsOpen, lastSyncedValue);

  return (
    <AutocompleteConfigured
      open={isOpen && (!isEmpty || recentOptions.length > 0)}
      autoHighlight={!isEmpty} // don't preview a recent item just by focusing the input
      onClose={(_event, reason) => {
        setIsOpen(false);
        // On 'selectOption' the user picked a result and onSelected() is
        // already navigating to it. Re-arming the debounced URL sync here would
        // fire Router.push('/') ~800 ms later and abort that navigation — the
        // loader runs, vanishes, and the panel never opens. So only sync the
        // (cleared) query to the URL when the dropdown closes without a pick.
        if (reason !== 'selectOption') {
          setUrlQuery('', lastSyncedValue);
        }
        setPreview(null);
      }}
      onOpen={() => {
        setIsOpen(true);
        setUrlQuery(inputValue, lastSyncedValue);
      }}
      inputValue={inputValue}
      options={options}
      getOptionLabel={getOptionLabel}
      onChange={onSelected}
      onHighlightChange={onHighlight}
      renderOption={renderOptionFactory(inputValue)}
      renderInput={renderInputFactory(
        setInputValue,
        autocompleteRef,
        autoFocus,
      )}
      filterOptions={(option) => option}
      getOptionDisabled={(option) =>
        option.type === 'loader' || option.type === 'separator'
      }
      getOptionKey={(option) => JSON.stringify(option)}
    />
  );
};
