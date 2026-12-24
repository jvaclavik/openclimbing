/**
 * @jest-environment jsdom
 */
import React from 'react';
import { createTheme, ThemeProvider } from '@mui/material';
import { fireEvent, render, screen } from '@testing-library/react';
import { AutocompleteInput } from '../AutocompleteInput';
import { addRecentOption } from '../recentOptions';
import { Option } from '../types';

const mockPush = jest.fn();
const mockSetPreview = jest.fn();

jest.mock('dice-coefficient', () => ({ diceCoefficient: () => 0 })); // ESM only
jest.mock('next/router', () => ({
  __esModule: true,
  default: { push: (url: string) => mockPush(url) },
  useRouter: () => ({ query: {} }),
}));
jest.mock('../../../services/intl', () => ({
  t: (key: string) => key,
  intl: { lang: 'en' },
}));
jest.mock('../../utils/FeatureContext', () => ({
  useFeatureContext: () => ({
    setFeature: jest.fn(),
    setPreview: mockSetPreview,
  }),
}));
jest.mock('../../utils/MapStateContext', () => ({
  useMapStateContext: () => ({ view: ['10', '50', '14'], bbox: undefined }),
}));
jest.mock('../../utils/SnackbarContext', () => ({
  useSnackbar: () => ({ showToast: jest.fn() }),
}));
jest.mock('../../utils/userSettings/UserSettingsContext', () => ({
  useUserSettingsContext: () => ({ userSettings: {} }),
}));
jest.mock('../../utils/icons/PoiIcon', () => ({ PoiIcon: () => null }));

const crag = {
  type: 'climbing',
  climbing: {
    type: 'crag',
    osmType: 'relation',
    osmId: 123,
    name: 'Roviště',
    lon: 14,
    lat: 50,
  },
} as Option;

const renderAndClick = () => {
  // the popup is anchored to this element
  const autocompleteRef = {
    current: document.body,
  } as unknown as React.MutableRefObject<undefined>;
  render(
    <ThemeProvider theme={createTheme()}>
      <AutocompleteInput
        autocompleteRef={autocompleteRef}
        setIsLoading={jest.fn()}
      />
    </ThemeProvider>,
  );
  const input = screen.getByRole('combobox');
  fireEvent.mouseDown(input);
  fireEvent.click(input);
};

describe('AutocompleteInput with empty input', () => {
  beforeEach(() => {
    window.localStorage.clear();
    jest.clearAllMocks();
  });

  it('offers recent options and opens the selected one', () => {
    addRecentOption(crag);
    renderAndClick();

    expect(screen.getByText('searchbox.section.recent')).toBeTruthy();
    expect(mockSetPreview).not.toHaveBeenCalled(); // nothing is auto-highlighted

    fireEvent.click(screen.getByText('Roviště'));
    expect(mockPush).toHaveBeenCalledWith('/relation/123');
  });

  it('shows no popup without history', () => {
    renderAndClick();
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.queryByText('No options')).toBeNull();
  });
});
