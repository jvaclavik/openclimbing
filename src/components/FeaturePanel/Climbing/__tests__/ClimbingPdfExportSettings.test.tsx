import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { lightTheme } from '../../../../helpers/theme';
import { ClimbingPdfExportDialog } from '../ClimbingPdfExportDialog';
import { useRelatedPlaces } from '../useRelatedPlaces';

const route = (id: number, grade: string) => ({
  osmMeta: { type: 'node', id },
  tags: {
    climbing: 'route_bottom',
    name: `Route ${id}`,
    description: `About route ${id}`,
    'climbing:grade:uiaa': grade,
  },
});

const mockFeature = {
  osmMeta: { type: 'relation', id: 1 },
  tags: {
    climbing: 'crag',
    name: 'Crag',
    description: 'Lovely limestone',
    website: 'https://web.cz',
    url: 'https://topo.cz/crag',
  },
  center: [14, 50],
  memberFeatures: [route(2, '5'), route(3, '7')],
};

type MockMapProps = {
  parkings: unknown[];
  onReady: (ready: boolean) => void;
};

const place = (id: number, tags: Record<string, string>) => ({
  osmMeta: { type: 'node', id },
  tags,
  center: [14, 50],
});

jest.mock('next/dynamic', () => () => {
  function MockMap({ parkings, onReady }: MockMapProps) {
    return (
      <button type="button" onClick={() => onReady(true)}>
        map with {parkings.length} parkings
      </button>
    );
  }
  return MockMap;
});
jest.mock('../useRelatedPlaces', () => ({
  ...jest.requireActual('../useRelatedPlaces'),
  useRelatedPlaces: jest.fn(),
}));
jest.mock('../RouteDistribution', () => ({
  RouteDistribution: ({ features }: { features: unknown[] }) => (
    <div>histogram of {features.length}</div>
  ),
}));
jest.mock('../GradeSystemSelect', () => ({ GradeSystemSelect: () => null }));
jest.mock('../ClimbingBadges', () => ({ ClimbingBadges: () => null }));
jest.mock('../ConvertedRouteDifficultyBadge', () => ({
  ConvertedRouteDifficultyBadge: () => null,
}));
jest.mock('../../../utils/FeatureContext', () => ({
  useFeatureContext: () => ({ feature: mockFeature }),
}));
jest.mock('../../../utils/TicksContext', () => ({
  useTicksContext: () => ({ isTicked: () => false, ticks: [] }),
}));
jest.mock('../../../utils/userSettings/UserSettingsContext', () => ({
  useUserSettingsContext: () => ({
    userSettings: {},
    setUserSetting: jest.fn(),
  }),
}));

const PLACES = [
  place(10, { amenity: 'parking' }),
  place(11, { amenity: 'toilets' }),
];
const mockRelatedPlaces = (places: unknown[]) =>
  (useRelatedPlaces as jest.Mock).mockReturnValue(places);

const renderDialog = () => {
  render(
    <ThemeProvider theme={lightTheme}>
      <ClimbingPdfExportDialog isOpen onClose={jest.fn()} />
    </ThemeProvider>,
  );
  fireEvent.click(screen.getByTestId('SettingsIcon'));
};
const toggle = (name: string) =>
  fireEvent.click(screen.getByText(`climbingpanel.pdf_export_show_${name}`));

describe('PDF export settings', () => {
  beforeEach(() => mockRelatedPlaces(PLACES));

  test.each([
    ['description', 'Lovely limestone'],
    ['description', 'About route 2'],
    ['links', 'web.cz'],
    ['links', 'topo.cz/crag'],
    ['routes_count', /pdf_export_routes_count/],
  ])('%s is printed until switched off (%s)', (option, text) => {
    renderDialog();
    expect(screen.getByText(text)).toBeTruthy();
    toggle(option);
    expect(screen.queryByText(text)).toBeNull();
  });

  test('histogram is printed only when switched on', () => {
    renderDialog();
    expect(screen.queryByText(/^histogram of/)).toBeNull();
    toggle('histogram');
    expect(screen.getByText('histogram of 2')).toBeTruthy();
  });

  test('only parkings are passed to the map, until switched off', () => {
    renderDialog();
    expect(screen.getByText('map with 1 parkings')).toBeTruthy();
    toggle('parking');
    expect(screen.getByText('map with 0 parkings')).toBeTruthy();
  });

  test('printing waits for a new map when the parkings arrive later', () => {
    const isPrintDisabled = () =>
      screen
        .getByText('climbingpanel.pdf_export_print')
        .closest('button')
        .hasAttribute('disabled');

    mockRelatedPlaces([]);
    renderDialog();
    expect(isPrintDisabled()).toBe(true);
    fireEvent.click(screen.getByText('map with 0 parkings'));
    expect(isPrintDisabled()).toBe(false);

    mockRelatedPlaces(PLACES);
    toggle('histogram'); // just to rerender
    expect(isPrintDisabled()).toBe(true);
    fireEvent.click(screen.getByText('map with 1 parkings'));
    expect(isPrintDisabled()).toBe(false);
  });
});
