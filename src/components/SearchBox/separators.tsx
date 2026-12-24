import styled from '@emotion/styled';
import orderBy from 'lodash/orderBy';
import React from 'react';
import { ClimbingOption, Option } from './types';
import { t } from '../../services/intl';
import type { TranslationId } from '../../services/types';

type ClimbingType = ClimbingOption['climbing']['type'];

const CLIMBING_SECTIONS: Record<ClimbingType, string> = {
  area: 'climbing-area',
  crag: 'climbing-crag',
  route: 'climbing-route',
  route_top: 'climbing-route',
  ferrata: 'climbing-ferrata',
  gym: 'climbing-gym',
};

const CLIMBING_SECTIONS_ORDER = [
  'climbing-area',
  'climbing-crag',
  'climbing-route',
  'climbing-ferrata',
  'climbing-gym',
];

const SECTION_LABELS: Record<string, TranslationId> = {
  recent: 'searchbox.section.recent',
  'climbing-area': 'searchbox.section.areas',
  'climbing-crag': 'searchbox.section.crags',
  'climbing-route': 'searchbox.section.routes',
  'climbing-ferrata': 'searchbox.section.ferratas',
  'climbing-gym': 'searchbox.section.gyms',
  preset: 'searchbox.section.categories',
  geocoder: 'searchbox.section.places',
  'preset-rest': 'searchbox.section.more_categories',
};

const getClimbingSection = ({ climbing }: ClimbingOption) =>
  CLIMBING_SECTIONS[climbing.type];

// only areas and crags have routeCount, the rest stays sorted by distance (orderBy is stable)
const sortByRouteCount = (options: ClimbingOption[]) =>
  orderBy(options, ({ climbing }) => climbing.routeCount ?? 0, 'desc');

const withHeader = (section: string, options: Option[]): Option[] =>
  options.length
    ? [{ type: 'separator', separator: { section } }, ...options]
    : [];

type SearchResults = {
  climbingOptions: ClimbingOption[];
  firstTwoPresets: Option[];
  geocoderOptions: Option[];
  restPresets: Option[];
};

export const getSortedSections = ({
  climbingOptions,
  firstTwoPresets,
  geocoderOptions,
  restPresets,
}: SearchResults): Option[] => [
  ...CLIMBING_SECTIONS_ORDER.flatMap((section) =>
    withHeader(
      section,
      sortByRouteCount(
        climbingOptions.filter(
          (option) => getClimbingSection(option) === section,
        ),
      ),
    ),
  ),
  ...withHeader('preset', firstTwoPresets),
  ...withHeader('geocoder', geocoderOptions),
  // there may be dozens of loosely matching presets, so they must not push places down
  ...withHeader('preset-rest', restPresets),
];

const Header = styled.div`
  width: 100%;
  padding: 10px 12px 4px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.palette.text.secondary};
`;

type SeparatorRowProps = {
  section?: string;
};

export const SeparatorRow = ({ section }: SeparatorRowProps) => {
  const labelId = section ? SECTION_LABELS[section] : undefined;
  if (!labelId) {
    return null;
  }
  return <Header>{t(labelId)}</Header>;
};
