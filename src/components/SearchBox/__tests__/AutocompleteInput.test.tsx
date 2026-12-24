/**
 * @jest-environment jsdom
 */
import React from 'react';
import { createTheme, ThemeProvider } from '@mui/material';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AutocompleteInput } from '../AutocompleteInput';
import { addRecentOption } from '../recentOptions';
import { ClimbingOption, Option } from '../types';

const mockPush = jest.fn();
const mockSetPreview = jest.fn();
const mockFetchJson = jest.fn();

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
jest.mock('../../../services/fetch', () => ({
  abortFetch: jest.fn(),
  fetchJson: (url: string) => mockFetchJson(url),
}));
jest.mock('../options/preset', () => ({
  getPresetOptions: async () => ({ firstTwoPresets: [], restPresets: [] }),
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

describe('AutocompleteInput search', () => {
  const place = {
    geometry: { coordinates: [14, 50] },
    properties: { name: 'Praha', osm_key: 'place', osm_value: 'city' },
  };
  const isPhoton = (url: string) => url.includes('photon');

  const search = () => {
    renderAndClick();
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: 'rov' },
    });
  };

  beforeEach(() => {
    window.localStorage.clear();
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it('shows climbing results when the geocoder is down', async () => {
    mockFetchJson.mockImplementation(async (url: string) => {
      if (isPhoton(url)) throw new Error('Failed to fetch');
      return [(crag as ClimbingOption).climbing];
    });
    search();

    expect(await screen.findByText('searchbox.section.crags')).toBeTruthy();
    await waitFor(() => expect(screen.queryByText('loading')).toBeNull());
  });

  it('shows climbing results while the geocoder is still loading', async () => {
    mockFetchJson.mockImplementation((url: string) =>
      isPhoton(url)
        ? new Promise(() => {})
        : Promise.resolve([(crag as ClimbingOption).climbing]),
    );
    search();

    expect(await screen.findByText('searchbox.section.crags')).toBeTruthy();
    expect(screen.getByText('loading')).toBeTruthy();
  });

  it('shows places when the climbing search is down', async () => {
    mockFetchJson.mockImplementation(async (url: string) => {
      if (isPhoton(url)) return { features: [place] };
      throw new Error('500');
    });
    search();

    expect(await screen.findByText('Praha')).toBeTruthy();
    expect(screen.queryByText('loading')).toBeNull();
  });
});
