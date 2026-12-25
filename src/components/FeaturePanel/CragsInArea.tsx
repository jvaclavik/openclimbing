import styled from '@emotion/styled';
import { Box, Chip, Stack, Typography } from '@mui/material';
import Router from 'next/router';
import React, { useMemo, useState } from 'react';
import { Virtuoso } from 'react-virtuoso';
import { getLabel } from '../../helpers/featureLabel';
import { getOsmappLink, getShortId, getUrlOsmId } from '../../services/helpers';
import { addFeatureCenterToCache } from '../../services/osm/featureCenterToCache';
import { Feature, isInstant } from '../../services/types';
import { isClimbingCragLike, isClimbingRelatedPlace } from '../../utils';
import { ClientOnly, isModifiedClick, useMobileMode } from '../helpers';
import { useFeatureContext } from '../utils/FeatureContext';
import { PANEL_GAP, PanelSidePadding } from '../utils/PanelHelpers';
import { PoiIcon } from '../utils/icons/PoiIcon';
import { tint } from '../utils/panelUi';

import Link from 'next/link';
import { getInstantImage } from '../../services/images/getImageDefs';
import { intl, t } from '../../services/intl';
import { CragsInAreaSort } from './Climbing/CragsInAreaSort/CragsInAreaSort';
import { useCragsInAreaSort } from './Climbing/CragsInAreaSort/utils/useCragsInAreaSort';
import { CragsInAreaFilter } from './Climbing/Filter/CragsInAreaFilter';
import {
  useGetFilteredCrags,
  useGetMemberCrags,
} from './Climbing/Filter/utils/useGetFilteredCrags';
import { Chevron, IconTile } from './Climbing/IconTile';
import { PanelLabel } from './Climbing/PanelLabel';
import { PhotoCoverageRing } from './Climbing/PhotoCoverageRing';
import { RouteDistribution } from './Climbing/RouteDistribution';
import { naturalSort } from './Climbing/utils/array';
import { hasPathOnPhoto } from './Climbing/utils/photo';
import { Slider, Wrapper } from './FeatureImages/FeatureImages';
import { getClickHandler } from './FeatureImages/Image/helpers';
import { tileCss } from './FeatureImages/helpers';
import { Image } from './FeatureImages/Image/Image';
import { getClimbingPhotoAlt } from './FeatureImages/getClimbingPhotoAlt';

const MAX_CRAG_CARD_IMAGES = 3;
const MAX_AREA_CARD_IMAGES = 20;
const MORE_IMAGES_STEP = 10; // photos added by one click on the "+N" tile

const findScrollParent = (el: HTMLElement | null): HTMLElement | undefined => {
  let node = el?.parentElement ?? null;
  while (node) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === 'auto' || overflowY === 'scroll') {
      return node;
    }
    node = node.parentElement;
  }
  return undefined;
};

type ListItem =
  | { kind: 'area'; feature: Feature }
  | { kind: 'crag'; feature: Feature }
  | { kind: 'other'; feature: Feature };

const CARD_GAP = '12px';

// Each crag is a surface of its own – with a dozen of them in an area, plain
// stacked blocks read as one long wall of text.
const Container = styled.div`
  --content-gap: ${CARD_GAP};
  padding: ${CARD_GAP} 0;
  border-radius: 12px;
  overflow: hidden;
  background-color: ${({ theme }) => tint(theme, 0.035)};
  transition: background-color 0.15s ease;

  @media (hover: hover) {
    &:hover {
      background-color: ${({ theme }) => tint(theme, 0.07)};
    }
  }
`;

const InnerContainer = styled.div`
  overflow: auto;
  flex-direction: column;
  display: flex;
  gap: 8px;
  justify-content: space-between;
  cursor: pointer;
  &:hover {
    ${Chevron} {
      transform: translateX(2px);
      color: ${({ theme }) => theme.palette.text.primary};
    }
  }
`;

const CragListContainer = styled.div`
  margin-top: 12px;
  padding: 0 ${PANEL_GAP};
  min-height: 1px;
`;

const ListRow = styled.div`
  padding-bottom: 12px;
`;

const CragName = styled.div`
  margin: 0;
  display: flex;
  flex-direction: row;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
`;

// No underline on the heading – the whole card is the target, and its hover
// tint already says so. Underlining just the text would point at the text.
const StyledLink = styled(Link)`
  text-decoration: none !important;
`;

const ChipContent = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  color: ${({ theme }) => theme.palette.text.secondary};
  font-size: 12px;
  white-space: nowrap;
`;

const TypeLabel = styled.span`
  color: ${({ theme }) => theme.palette.text.secondary};
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  white-space: nowrap;
`;

const Header = ({
  label,
  chipContent,
  typeLabel,
}: {
  label: string;
  chipContent?: React.ReactNode;
  typeLabel?: string;
}) => (
  <PanelSidePadding>
    <CragName>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'baseline',
          gap: 1,
          overflow: 'hidden',
        }}
      >
        <Typography
          variant="h4"
          component="h3"
          color="primary"
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            lineHeight: 1.2,
          }}
        >
          {label}
        </Typography>
        {typeLabel && <TypeLabel>{typeLabel}</TypeLabel>}
      </Box>
      {chipContent}
    </CragName>
  </PanelSidePadding>
);

const AreaHeaderRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

// PoiIcon has a margin for a text next to it
const AreaIconTile = styled(IconTile)`
  & > * {
    margin-right: 0;
  }
`;

const AreaTexts = styled.div`
  flex: 1;
  min-width: 0;
`;

const AreaName = styled(Typography)`
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  overflow-wrap: anywhere;
  line-height: 1.2;
` as typeof Typography;

const AreaMeta = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 6px;
  margin-top: 4px;
  color: ${({ theme }) => theme.palette.text.secondary};
  font-size: 12px;
  line-height: 1.4;
`;

// The name has the whole width for itself, the numbers are below it.
const AreaHeader = ({
  feature,
  children,
}: {
  feature: Feature;
  children: React.ReactNode;
}) => (
  <PanelSidePadding>
    <AreaHeaderRow>
      <AreaIconTile>
        <PoiIcon tags={feature.tags} size={18} middle />
      </AreaIconTile>
      <AreaTexts>
        <AreaName variant="h4" component="h3" color="primary">
          {getLabel(feature)}
        </AreaName>
        <AreaMeta>{children}</AreaMeta>
      </AreaTexts>
      <Chevron />
    </AreaHeaderRow>
  </PanelSidePadding>
);

// a crag's parking, toilets… aren't routes
const getCragRoutes = (crag: Feature): Feature[] =>
  (crag.memberFeatures ?? []).filter(
    ({ tags }) => !isClimbingRelatedPlace(tags),
  );

const AreaInfo = ({
  crags,
  subAreas,
}: {
  crags: Feature[];
  subAreas: Feature[];
}) => {
  const { feature } = useFeatureContext();
  const numberOfRoutes =
    crags.reduce((acc, crag) => acc + getCragRoutes(crag).length, 0) +
    subAreas.reduce((acc, subArea) => acc + countRoutesInArea(subArea), 0);
  const routesWithPhoto =
    crags.reduce(
      (acc, crag) => acc + countRoutesWithPhoto(getCragRoutes(crag)),
      0,
    ) +
    subAreas.reduce(
      (acc, subArea) => acc + countRoutesWithPhotoInArea(subArea),
      0,
    );
  const totalItems = crags.length + subAreas.length;

  return (
    <PanelLabel
      addition={
        totalItems >= 2 ? (
          <NumberOfVisible
            crags={crags.length}
            areas={subAreas.length}
            routes={numberOfRoutes}
            routesWithPhoto={routesWithPhoto}
          />
        ) : null
      }
    >
      {t('featurepanel.climbing_sectors')}{' '}
      {feature.tags.name
        ? `${t('featurepanel.climbing_sectors_in')} ${feature.tags.name}`
        : ''}
    </PanelLabel>
  );
};

type CardImage = {
  def: Feature['imageDefs'][number];
  image: ReturnType<typeof getInstantImage>;
  owner?: Feature;
};

const MoreImagesTileWrapper = styled.div`
  ${tileCss}
  width: 120px;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border: 1px dashed ${({ theme }) => theme.palette.divider};
  background-color: ${({ theme }) => theme.palette.background.elevation};
  color: ${({ theme }) => theme.palette.text.secondary};
  font-size: 13px;
  font-weight: 600;
  white-space: normal;
  text-align: center;
  cursor: pointer;

  &:hover {
    background-color: ${({ theme }) => theme.palette.action.hover};
  }
`;

const MoreImagesCount = styled.span`
  color: ${({ theme }) => theme.palette.primary.main};
  font-size: 22px;
  font-weight: 700;
`;

// The card is a link to the crag, so the tile must not navigate.
export const MoreImagesTile = ({
  hiddenCount,
  onShowMore,
}: {
  hiddenCount: number;
  onShowMore: () => void;
}) => {
  const handleClick = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onShowMore();
  };

  return (
    <MoreImagesTileWrapper
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleClick(e);
      }}
    >
      <MoreImagesCount>+{hiddenCount}</MoreImagesCount>
      {t('featurepanel.more_photos')}
    </MoreImagesTileWrapper>
  );
};

export const Gallery = ({
  images,
  initialCount,
  feature,
  priority,
}: {
  images: CardImage[];
  initialCount: number;
  feature: Feature;
  priority?: boolean;
}) => {
  const [count, setCount] = useState(initialCount);
  const hiddenCount = images.length - count;

  return (
    <Wrapper>
      <Slider>
        {images.slice(0, count).map((item, index) => {
          const owner = item.owner ?? feature;
          const openTopo = getClickHandler(owner, item.def);
          return (
            <Image
              key={item.image.imageUrl}
              def={item.def}
              image={item.image}
              alt={getClimbingPhotoAlt(owner, item.def)}
              onClick={openTopo}
              actionLabel={
                openTopo ? t('featurepanel.photo_show_topo') : undefined
              }
              actionAccent={!!openTopo}
              priority={priority && index === 0}
            />
          );
        })}
        {hiddenCount > 0 && (
          <MoreImagesTile
            hiddenCount={hiddenCount}
            onShowMore={() => setCount((prev) => prev + MORE_IMAGES_STEP)}
          />
        )}
      </Slider>
    </Wrapper>
  );
};

const getFeatureImages = (feature: Feature): CardImage[] =>
  naturalSort(
    feature?.imageDefs?.filter(isInstant)?.map((def) => ({
      def,
      image: getInstantImage(def),
      owner: feature,
    })) ?? [],
    (item) => item.def.k,
  );

const countRoutesInArea = (feature: Feature): number =>
  (feature.memberFeatures ?? []).reduce((acc, child) => {
    if (isClimbingCragLike(child.tags)) {
      return acc + getCragRoutes(child).length;
    }
    if (child.tags.climbing === 'area') {
      return acc + countRoutesInArea(child);
    }
    return acc;
  }, 0);

const countRoutesWithPhoto = (routes: Feature[] = []): number =>
  routes.filter((route) => hasPathOnPhoto(route.tags)).length;

const countRoutesWithPhotoInArea = (feature: Feature): number =>
  (feature.memberFeatures ?? []).reduce((acc, child) => {
    if (isClimbingCragLike(child.tags)) {
      return acc + countRoutesWithPhoto(getCragRoutes(child));
    }
    if (child.tags.climbing === 'area') {
      return acc + countRoutesWithPhotoInArea(child);
    }
    return acc;
  }, 0);

// A few photos of the area and of each of its members first, the rest after
// them – so revealing more never reorders what is already shown.
export const collectAreaImages = (feature: Feature) => {
  const perFeature = [feature, ...(feature.memberFeatures ?? [])].map(
    getFeatureImages,
  );
  const preview = perFeature.flatMap((images) =>
    images.slice(0, MAX_CRAG_CARD_IMAGES),
  );
  const rest = perFeature.flatMap((images) =>
    images.slice(MAX_CRAG_CARD_IMAGES),
  );
  return {
    images: [...preview, ...rest],
    initialCount: Math.min(preview.length, MAX_AREA_CARD_IMAGES),
  };
};

const CragItem = ({
  feature,
  showTypeLabel,
  priority,
}: {
  feature: Feature;
  showTypeLabel?: boolean;
  priority?: boolean;
}) => {
  const mobileMode = useMobileMode();
  const { setPreview } = useFeatureContext();
  const handleHover = () => feature.center && setPreview(feature);

  const images = getFeatureImages(feature);
  // memberFeatures are missing when the crag tree wasn't loaded
  const routeCount = feature.memberFeatures
    ? getCragRoutes(feature).length
    : (feature.members?.length ?? 0);
  const isTypedCrag = feature.tags.climbing === 'crag';
  const label = getLabel(feature);

  const getOnClickWithHash = (e) => {
    if (isModifiedClick(e)) return;
    e.preventDefault();
    if (feature.center) {
      // seed the center so fetchFeature() skips the slow Overpass center query
      addFeatureCenterToCache(getShortId(feature.osmMeta), feature.center);
    }
    Router.push(`/${getUrlOsmId(feature.osmMeta)}${window.location.hash}`);
  };

  return (
    <Container>
      <StyledLink
        href={`/${getUrlOsmId(feature.osmMeta)}`}
        locale={intl.lang}
        onClick={getOnClickWithHash}
        onMouseEnter={mobileMode ? undefined : handleHover}
        onMouseLeave={() => setPreview(null)}
        title={isTypedCrag ? `${t('featurepanel.sector')} ${label}` : label}
      >
        <InnerContainer>
          <Header
            label={label}
            chipContent={
              routeCount ? (
                <ChipContent>
                  <span>
                    <strong>{routeCount}</strong> {t('featurepanel.routes')}
                  </span>
                  <PhotoCoverageRing
                    total={routeCount}
                    withPhoto={countRoutesWithPhoto(getCragRoutes(feature))}
                  />
                </ChipContent>
              ) : undefined
            }
            typeLabel={
              showTypeLabel && isTypedCrag
                ? t('featurepanel.type_crag')
                : undefined
            }
          />
          {images.length ? (
            <Gallery
              feature={feature}
              images={images}
              initialCount={MAX_CRAG_CARD_IMAGES}
              priority={priority}
            />
          ) : null}
        </InnerContainer>
      </StyledLink>
      {routeCount > 0 && feature.memberFeatures?.length > 0 && (
        <RouteDistribution
          features={getCragRoutes(feature)}
          variant="compact"
        />
      )}
    </Container>
  );
};

const AreaItem = ({
  feature,
  priority,
}: {
  feature: Feature;
  priority?: boolean;
}) => {
  const mobileMode = useMobileMode();
  const { setPreview } = useFeatureContext();
  const handleHover = () => feature.center && setPreview(feature);

  const { images, initialCount } = collectAreaImages(feature);
  const cragCount =
    feature.memberFeatures?.filter(({ tags }) => isClimbingCragLike(tags))
      .length ?? 0;
  const subAreaCount =
    feature.memberFeatures?.filter(({ tags }) => tags.climbing === 'area')
      .length ?? 0;

  const routeCount = countRoutesInArea(feature);
  const hasAnyCount = subAreaCount > 0 || cragCount > 0 || routeCount > 0;

  const getOnClickWithHash = (e) => {
    if (isModifiedClick(e)) return;
    e.preventDefault();
    if (feature.center) {
      // seed the center so fetchFeature() skips the slow Overpass center query
      addFeatureCenterToCache(getShortId(feature.osmMeta), feature.center);
    }
    Router.push(`/${getUrlOsmId(feature.osmMeta)}${window.location.hash}`);
  };

  return (
    <Container>
      <StyledLink
        href={`/${getUrlOsmId(feature.osmMeta)}`}
        locale={intl.lang}
        onClick={getOnClickWithHash}
        onMouseEnter={mobileMode ? undefined : handleHover}
        onMouseLeave={() => setPreview(null)}
        title={`${t('featurepanel.area')} ${getLabel(feature)}`}
      >
        <InnerContainer>
          <AreaHeader feature={feature}>
            <span>
              {t('featurepanel.type_area')}
              {hasAnyCount && ' · '}
              <CountSummary
                areas={subAreaCount}
                crags={cragCount}
                routes={routeCount}
                separator=" · "
              />
            </span>
            {routeCount > 0 && (
              <PhotoCoverageRing
                total={routeCount}
                withPhoto={countRoutesWithPhotoInArea(feature)}
              />
            )}
          </AreaHeader>
          {images.length ? (
            <Gallery
              feature={feature}
              images={images}
              initialCount={initialCount}
              priority={priority}
            />
          ) : null}
        </InnerContainer>
      </StyledLink>
    </Container>
  );
};

const CragList = ({
  crags,
  subAreas,
}: {
  crags: Feature[];
  subAreas: Feature[];
}) => {
  const { feature } = useFeatureContext();
  const hasMixed = subAreas.length > 0 && crags.length > 0;

  const [scrollParent, setScrollParent] = useState<HTMLElement | undefined>();

  const setListEl = (el: HTMLDivElement | null) => {
    setScrollParent(el ? findScrollParent(el) : undefined);
  };

  const items = useMemo<ListItem[]>(() => {
    // related places (parking, toilets…) have their own section above
    const otherFeatures = feature.memberFeatures.filter(
      ({ tags }) =>
        !isClimbingCragLike(tags) &&
        tags.climbing !== 'area' &&
        !isClimbingRelatedPlace(tags),
    );
    return [
      ...subAreas.map((f) => ({ kind: 'area' as const, feature: f })),
      ...crags.map((f) => ({ kind: 'crag' as const, feature: f })),
      ...otherFeatures.map((f) => ({ kind: 'other' as const, feature: f })),
    ];
  }, [crags, feature.memberFeatures, subAreas]);

  return (
    <Box
      sx={{
        mt: 2,
        mb: 4,
      }}
    >
      <CragListContainer ref={setListEl}>
        {scrollParent && items.length > 0 ? (
          <Virtuoso
            customScrollParent={scrollParent}
            data={items}
            increaseViewportBy={{ top: 1200, bottom: 1600 }}
            defaultItemHeight={160}
            computeItemKey={(index, item) =>
              `${item.kind}-${getOsmappLink(item.feature)}-${index}`
            }
            itemContent={(_index, item) => (
              <ListRow>
                {item.kind === 'area' && (
                  <AreaItem feature={item.feature} priority={_index === 0} />
                )}
                {item.kind === 'crag' && (
                  <CragItem
                    feature={item.feature}
                    showTypeLabel={hasMixed}
                    priority={_index === 0}
                  />
                )}
                {item.kind === 'other' && (
                  <CragItem feature={item.feature} priority={_index === 0} />
                )}
              </ListRow>
            )}
          />
        ) : null}
      </CragListContainer>
    </Box>
  );
};

const NoWrap = styled.span`
  white-space: nowrap;
`;

const CountSummary = (props: {
  crags: number;
  areas: number;
  routes: number;
  separator?: string;
}) => {
  const { separator = ', ' } = props;
  const parts: React.ReactNode[] = [];
  if (props.areas > 0) {
    parts.push(
      <>
        <strong>{props.areas}</strong> {t('featurepanel.areas')}
      </>,
    );
  }
  if (props.crags > 0) {
    parts.push(
      <>
        <strong>{props.crags}</strong> {t('featurepanel.sectors')}
      </>,
    );
  }
  if (props.routes > 0) {
    parts.push(
      <>
        <strong>{props.routes}</strong> {t('featurepanel.routes')}
      </>,
    );
  }
  if (parts.length === 0) {
    return null;
  }
  return (
    <>
      {parts.map((part, i) => (
        <React.Fragment key={i}>
          {i > 0 && separator}
          <NoWrap>{part}</NoWrap>
        </React.Fragment>
      ))}
    </>
  );
};

const NumberOfVisible = (props: {
  crags: number;
  areas: number;
  routes: number;
  routesWithPhoto: number;
}) => {
  if (props.areas === 0 && props.crags === 0 && props.routes === 0) {
    return null;
  }
  return (
    <Chip
      size="small"
      variant="outlined"
      label={
        <ChipContent>
          <CountSummary
            crags={props.crags}
            areas={props.areas}
            routes={props.routes}
          />
          {props.routes > 0 && (
            <PhotoCoverageRing
              total={props.routes}
              withPhoto={props.routesWithPhoto}
            />
          )}
        </ChipContent>
      }
      sx={{ position: 'relative', top: 2, fontWeight: 'normal' }}
    />
  );
};

const NumberOfHiddenCrags = ({ crags }: { crags: Feature[] }) => {
  const unfilteredCrags = useGetMemberCrags();
  const numberOfHiddenCrags = unfilteredCrags.length - crags.length;
  if (!numberOfHiddenCrags) {
    return null;
  }

  return (
    <ClientOnly>
      <Typography variant="caption" color="secondary" sx={{ paddingRight: 2 }}>
        <strong>{numberOfHiddenCrags}</strong> {t('featurepanel.hidden_crags')}
      </Typography>
    </ClientOnly>
  );
};

const AllCragsDistribution = ({ crags }: { crags: Feature[] }) => {
  const allCragRoutes = crags.flatMap(getCragRoutes);

  if (crags.length >= 2) {
    return <RouteDistribution features={allCragRoutes} gradePicker="label" />;
  }
  return null;
};

const FilterRow: React.FC = ({ children }) => (
  <Stack
    direction="row"
    spacing={0.5}
    sx={{
      justifyContent: 'flex-end',
      m: 1,
      alignItems: 'center',
    }}
  >
    {children}
  </Stack>
);

const useGetMemberAreas = () => {
  const { feature } = useFeatureContext();
  return feature.memberFeatures.filter(({ tags }) => tags.climbing === 'area');
};

const CragsInAreaInner = () => {
  const { sortByFn, sortBy, setSortBy } = useCragsInAreaSort();
  const unfilteredCrags = useGetMemberCrags();
  const crags = useGetFilteredCrags(unfilteredCrags).sort(sortByFn(sortBy));
  const unfilteredSubAreas = useGetMemberAreas();
  const subAreas = useGetFilteredCrags(unfilteredSubAreas).sort(
    sortByFn(sortBy),
  );

  return (
    <>
      {unfilteredCrags.length >= 2 && (
        <FilterRow>
          <NumberOfHiddenCrags crags={crags} />
          <CragsInAreaSort setSortBy={setSortBy} sortBy={sortBy} />
          <CragsInAreaFilter />
        </FilterRow>
      )}
      <AllCragsDistribution crags={crags} />
      <AreaInfo crags={crags} subAreas={subAreas} />
      <CragList crags={crags} subAreas={subAreas} />
    </>
  );
};

export const CragsInArea = () => {
  const { feature } = useFeatureContext();
  if (
    feature.tags.climbing !== 'area' ||
    !feature.memberFeatures?.some(({ tags }) => !isClimbingRelatedPlace(tags))
  ) {
    return null;
  }

  return <CragsInAreaInner />;
};
