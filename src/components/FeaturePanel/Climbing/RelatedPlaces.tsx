import styled from '@emotion/styled';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import Router from 'next/router';
import React, { useState } from 'react';
import { useQuery } from 'react-query';
import { getLabel, getTypeLabel, hasName } from '../../../helpers/featureLabel';
import { getPoiClass } from '../../../services/getPoiClass';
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
import { Maki } from '../../utils/icons/Maki';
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

// Unnamed places of the same type (typically paths) would repeat the same
// label – they are collapsed into one expandable row.
type Group = { key: string; typeLabel: string; places: Feature[] };
type Item = { place: Feature } | Group;

const groupUnnamed = (places: Feature[]): Item[] => {
  const groups = new Map<string, Group>();
  const items: Item[] = [];
  for (const place of places) {
    if (hasName(place)) {
      items.push({ place });
      continue;
    }
    const typeLabel = getTypeLabel(place) ?? getLabel(place);
    const group = groups.get(typeLabel);
    if (group) {
      group.places.push(place);
    } else {
      const newGroup = { key: `unnamed-${typeLabel}`, typeLabel, places: [] };
      newGroup.places.push(place);
      groups.set(typeLabel, newGroup);
      items.push(newGroup);
    }
  }
  return items.map((item) =>
    'places' in item && item.places.length === 1
      ? { place: item.places[0] }
      : item,
  );
};

const Card = styled.ul`
  margin: 8px 0 0;
  padding: 4px;
  list-style: none;
  border-radius: 12px;
  background-color: ${({ theme }) => tint(theme, 0.04)};
`;

const Row = styled.a`
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 8px;
  border-radius: 8px;
  color: ${({ theme }) => theme.palette.text.primary} !important;
  text-align: left;
  text-decoration: none !important;
  cursor: pointer;
  transition: background-color 0.15s ease;

  @media (hover: hover) {
    &:hover {
      background-color: ${({ theme }) => tint(theme, 0.06)};
    }
    &:hover .related-place-chevron {
      transform: translateX(2px);
      color: ${({ theme }) => theme.palette.text.primary};
    }
  }
`;

const RowButton = styled(Row.withComponent('button'))`
  border: 0;
  background-color: transparent;
  font: inherit;
`;

const IconTile = styled.span<{ $small?: boolean }>`
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: ${({ $small }) => ($small ? 28 : 36)}px;
  height: ${({ $small }) => ($small ? 28 : 36)}px;
  border-radius: 10px;
  background-color: ${({ theme }) => tint(theme, 0.06)};
`;

const Texts = styled.span`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
`;

const Name = styled.span`
  overflow: hidden;
  font-weight: 600;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Type = styled.span`
  color: ${({ theme }) => theme.palette.text.secondary};
  font-size: 12px;
  line-height: 1.3;
`;

const Chevron = styled(ChevronRightIcon)`
  flex: none;
  font-size: 20px;
  color: ${({ theme }) => theme.palette.text.secondary};
  transition:
    transform 0.15s ease,
    color 0.15s ease;
`;

const ExpandIcon = styled(ExpandMoreIcon, {
  shouldForwardProp: (prop) => !prop.startsWith('$'),
})<{ $open: boolean }>`
  flex: none;
  font-size: 20px;
  color: ${({ theme }) => theme.palette.text.secondary};
  transform: rotate(${({ $open }) => ($open ? 180 : 0)}deg);
  transition: transform 0.15s ease;
`;

const SubList = styled.ul`
  margin: 0 0 4px 22px;
  padding: 0 0 0 8px;
  list-style: none;
  border-left: 1px solid ${({ theme }) => tint(theme, 0.1)};
`;

const PlaceIcon = ({ place, small }: { place: Feature; small?: boolean }) => (
  <IconTile $small={small}>
    <Maki
      ico={getPoiClass(place.tags).class}
      size={small ? 14 : 18}
      themed
      middle
      withMarginRight={false}
      style={{ opacity: 0.8 }}
    />
  </IconTile>
);

const RelatedPlace = ({
  feature,
  label = getLabel(feature),
  small,
}: {
  feature: Feature;
  label?: string;
  small?: boolean;
}) => {
  const mobileMode = useMobileMode();
  const { setPreview, feature: parent } = useFeatureContext();
  const osmId = feature.osmMeta;
  const typeLabel = getTypeLabel(feature);
  // the place panel shows a back chip to this area/crag
  const href = `/${getUrlOsmId(osmId)}?back=${encodeURIComponent(
    `/${getUrlOsmId(parent.osmMeta)}`,
  )}`;

  const handleClick = (e: React.MouseEvent) => {
    if (isModifiedClick(e)) return;
    e.preventDefault();
    setPreview(null);
    if (feature.center) {
      // seed the center so fetchFeature() skips the slow Overpass center query
      addFeatureCenterToCache(getShortId(osmId), feature.center);
    }
    Router.push(`${href}${window.location.hash}`);
  };

  return (
    <li>
      <Row
        href={href}
        onClick={handleClick}
        onMouseEnter={
          mobileMode ? undefined : () => feature.center && setPreview(feature)
        }
        onMouseLeave={() => setPreview(null)}
      >
        <PlaceIcon place={feature} small={small} />
        <Texts>
          <Name>{label}</Name>
          {!small && typeLabel && typeLabel !== label && (
            <Type>{typeLabel}</Type>
          )}
        </Texts>
        <Chevron className="related-place-chevron" />
      </Row>
    </li>
  );
};

const UnnamedGroup = ({ group }: { group: Group }) => {
  const [open, setOpen] = useState(false);
  const { typeLabel, places } = group;

  return (
    <li>
      <RowButton
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <PlaceIcon place={places[0]} />
        <Texts>
          <Name>{typeLabel}</Name>
          <Type>
            {t('featurepanel.related_places_unnamed', {
              count: places.length,
            })}
          </Type>
        </Texts>
        <ExpandIcon $open={open} />
      </RowButton>
      {open && (
        <SubList>
          {places.map((place, index) => (
            <RelatedPlace
              key={getReactKey(place)}
              feature={place}
              label={`${typeLabel} ${index + 1}`}
              small
            />
          ))}
        </SubList>
      )}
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
        <Card>
          {groupUnnamed(places).map((item) =>
            'places' in item ? (
              <UnnamedGroup key={item.key} group={item} />
            ) : (
              <RelatedPlace
                key={getReactKey(item.place)}
                feature={item.place}
              />
            ),
          )}
        </Card>
      </PanelSidePadding>
    </>
  );
};
