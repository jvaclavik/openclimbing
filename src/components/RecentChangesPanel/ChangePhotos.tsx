import styled from '@emotion/styled';
import Router from 'next/router';
import React, { useMemo, useState } from 'react';
import { t } from '../../services/intl';
import {
  getInstantImage,
  ImageType,
  parsePathTag,
} from '../../services/images/getImageDefs';
import type { RecentChange } from '../../services/recent-changes/types';
import type { Feature, ImageDefFromTag } from '../../services/types';
import { isModifiedClick } from '../helpers';
import { MoreImagesTile } from '../FeaturePanel/CragsInArea';
import { Slider, Wrapper } from '../FeaturePanel/FeatureImages/FeatureImages';
import { Image } from '../FeaturePanel/FeatureImages/Image/Image';
import {
  photoNameKey,
  removeFilePrefix,
} from '../FeaturePanel/Climbing/utils/photo';
import { getFeaturePath } from './helpers';

const GalleryWrapper = styled(Wrapper)`
  --content-gap: 12px;
  margin: 10px -12px 0;
  width: calc(100% + 24px);
`;

type PhotoTile = {
  key: string;
  def: ImageDefFromTag;
  image: ImageType;
  change: RecentChange;
};

const toMember = (change: RecentChange) =>
  ({
    osmMeta: {
      type: change.osmType,
      id: change.osmId,
      version: change.version,
    },
    tags: change.tags,
  }) as unknown as Feature;

export const getPhotoTiles = (changes: RecentChange[]): PhotoTile[] => {
  const tiles = new Map<string, PhotoTile>();

  changes.forEach((change) => {
    if (change.action === 'delete') return;
    change.photos.forEach(({ file, path }) => {
      const key = photoNameKey(file);
      let tile = tiles.get(key);
      if (!tile) {
        const image = getInstantImage({ k: 'wikimedia_commons', v: file });
        if (!image) return;
        tile = {
          key,
          def: {
            type: 'tag',
            k: 'wikimedia_commons',
            v: file,
            instant: true,
            memberPaths: [],
          },
          image,
          change,
        };
        tiles.set(key, tile);
      }
      const points = parsePathTag(path);
      if (points?.length) {
        tile.def.memberPaths.push({ path: points, member: toMember(change) });
      }
    });
  });

  const all = [...tiles.values()];
  return [
    ...all.filter((tile) => tile.def.memberPaths.length),
    ...all.filter((tile) => !tile.def.memberPaths.length),
  ];
};

const getPhotoUrl = (tile: PhotoTile) => {
  const { change } = tile;
  if (change.tags.climbing === 'crag') {
    return `/${change.osmType}/${change.osmId}/climbing/photo/${removeFilePrefix(
      tile.def.v,
    )}`;
  }
  return getFeaturePath(change);
};

const INITIAL_COUNT = 3;
const MORE_STEP = 10;

export const ChangePhotos = ({ changes }: { changes: RecentChange[] }) => {
  const tiles = useMemo(() => getPhotoTiles(changes), [changes]);
  const [count, setCount] = useState(INITIAL_COUNT);
  if (!tiles.length) return null;

  const hiddenCount = tiles.length - count;

  return (
    <GalleryWrapper>
      <Slider>
        {tiles.slice(0, count).map((tile) => {
          const url = getPhotoUrl(tile);
          const isTopo = url.includes('/climbing/photo/');
          return (
            <Image
              key={tile.key}
              def={tile.def}
              image={tile.image}
              alt={tile.change.name ?? removeFilePrefix(tile.def.v)}
              onClick={(e) => {
                if (isModifiedClick(e)) {
                  window.open(url, '_blank', 'noopener');
                  return;
                }
                Router.push(url);
              }}
              actionLabel={
                isTopo
                  ? t('featurepanel.photo_show_topo')
                  : t('recent_changes.show_detail')
              }
              actionAccent={isTopo}
            />
          );
        })}
        {hiddenCount > 0 && (
          <MoreImagesTile
            hiddenCount={hiddenCount}
            onShowMore={() => setCount((value) => value + MORE_STEP)}
          />
        )}
      </Slider>
    </GalleryWrapper>
  );
};
