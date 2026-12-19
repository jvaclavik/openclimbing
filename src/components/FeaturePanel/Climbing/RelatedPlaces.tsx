import styled from '@emotion/styled';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import Router from 'next/router';
import React from 'react';
import { useQuery } from 'react-query';
import { getLabel, getTypeLabel } from '../../../helpers/featureLabel';
import {
  getReactKey,
  getShortId,
  getUrlOsmId,
} from '../../../services/helpers';
import { t } from '../../../services/intl';
import { addFeatureCenterToCache } from '../../../services/osm/featureCenterToCache';
import {
  fetchMissingMemberFeatures,
  getMissingMembers,
} from '../../../services/osm/fetchMissingMemberFeatures';
import { Feature } from '../../../services/types';
import { isClimbingCragOrArea, isClimbingRelatedPlace } from '../../../utils';
import { isModifiedClick, useMobileMode } from '../../helpers';
import { useFeatureContext } from '../../utils/FeatureContext';
import { PoiIcon } from '../../utils/icons/PoiIcon';
import { PanelSidePadding } from '../../utils/PanelHelpers';
import { tint } from '../../utils/panelUi';
import { PanelLabel } from './PanelLabel';

// parking first – it is what people look for before they set off
const ROLE_ORDER = ['parking'];
const getOrder = (feature: Feature) => {
  const index = ROLE_ORDER.indexOf(
    feature.osmMeta.role || feature.tags.amenity,
  );
  return index === -1 ? ROLE_ORDER.length : index;
};

const getRelatedPlaces = (memberFeatures: Feature[]) =>
  memberFeatures
    .filter(({ tags }) => isClimbingRelatedPlace(tags))
    .sort((a, b) => getOrder(a) - getOrder(b));

// Features loaded from the climbing-tiles DB lack non-climbing members, those
// are fetched from Overpass. Members loaded from OSM are already complete.
const useRelatedPlaces = (feature: Feature) => {
  const isClimbing = isClimbingCragOrArea(feature.tags);
  const missing = isClimbing ? getMissingMembers(feature) : [];
  const missingKey = missing.map(({ type, ref }) => `${type[0]}${ref}`);

  const { data: fetched = [] } = useQuery(
    ['relatedPlaces', ...missingKey],
    () => fetchMissingMemberFeatures(missing),
    { enabled: missing.length > 0, staleTime: Infinity },
  );

  if (!isClimbing) {
    return [];
  }
  return getRelatedPlaces([...(feature.memberFeatures ?? []), ...fetched]);
};

const List = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
`;

const PlaceLink = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 2px;
  max-width: 100%;
  padding: 6px 12px;
  border-radius: 16px;
  border: 1px solid ${({ theme }) => tint(theme, 0.12)};
  background-color: ${({ theme }) => tint(theme, 0.04)};
  color: ${({ theme }) => theme.palette.tertiary.main};
  text-decoration: none !important;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease;

  @media (hover: hover) {
    &:hover {
      background-color: ${({ theme }) => tint(theme, 0.1)};
      border-color: ${({ theme }) => tint(theme, 0.24)};
    }
  }
`;

const Chevron = styled(ChevronRightIcon)`
  margin-right: -6px;
  font-size: 16px;
  color: ${({ theme }) => theme.palette.text.secondary};
`;

const Name = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Type = styled.span`
  margin-left: 6px;
  color: ${({ theme }) => theme.palette.text.secondary};
  font-size: 12px;
  white-space: nowrap;
`;

const RelatedPlace = ({ feature }: { feature: Feature }) => {
  const mobileMode = useMobileMode();
  const { setPreview } = useFeatureContext();
  const osmId = feature.osmMeta;
  const label = getLabel(feature);
  const typeLabel = getTypeLabel(feature);

  const handleClick = (e: React.MouseEvent) => {
    if (isModifiedClick(e)) return;
    e.preventDefault();
    setPreview(null);
    if (feature.center) {
      // seed the center so fetchFeature() skips the slow Overpass center query
      addFeatureCenterToCache(getShortId(osmId), feature.center);
    }
    Router.push(`/${getUrlOsmId(osmId)}${window.location.hash}`);
  };

  return (
    <li>
      <PlaceLink
        href={`/${getUrlOsmId(osmId)}`}
        onClick={handleClick}
        onMouseEnter={
          mobileMode ? undefined : () => feature.center && setPreview(feature)
        }
        onMouseLeave={() => setPreview(null)}
      >
        <PoiIcon tags={feature.tags} size={16} middle themed />
        <Name>{label}</Name>
        {typeLabel && typeLabel !== label && <Type>{typeLabel}</Type>}
        <Chevron />
      </PlaceLink>
    </li>
  );
};

export const RelatedPlaces = () => {
  const { feature } = useFeatureContext();
  const places = useRelatedPlaces(feature);
  if (!places.length) {
    return null;
  }

  return (
    <>
      <PanelLabel>{t('featurepanel.related_places')}</PanelLabel>
      <PanelSidePadding>
        <List>
          {places.map((place) => (
            <RelatedPlace key={getReactKey(place)} feature={place} />
          ))}
        </List>
      </PanelSidePadding>
    </>
  );
};
