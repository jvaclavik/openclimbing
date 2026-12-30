import { Box } from '@mui/material';
import React, { useEffect, useState } from 'react';
import { t } from '../../../../../services/intl';
import { FeatureTags } from '../../../../../services/types';
import {
  isClimbingCragOrArea as isClimbingCragOrAreaFn,
  isClimbingRoute as isClimbingRouteFn,
} from '../../../../../utils';
import {
  getNextWikimediaCommonsIndex,
  getWikimediaCommonsKey,
  isWikimediaCommonsFileSlotKey,
} from '../../../Climbing/utils/photo';
import {
  getNextUrlKey,
  getUrlKeys,
  getUrlKeysAfterRemoval,
  isUrlKey,
} from '../../../../../helpers/urlTags';
import { useEditDialogContext } from '../../../helpers/EditDialogContext';
import { useCurrentItem } from '../../context/EditContext';
import { useMultiEdit } from '../../context/useMultiEdit';
import { EditDialogUploadHost } from '../../EditDialogUploadHost';
import { isDescriptionKey, isNameKey } from './DescriptionEditor';
import { MajorKeysFieldList } from './MajorKeysFieldList';
import { MajorKeysInactivePicker } from './MajorKeysInactivePicker';

const basicMajorKeys = ['name', 'description'];
const nonClimbingMajorKeys = ['phone', 'opening_hours'];
const climbingRouteMajorKeys = ['climbing:length', 'author'];
const majorKeys = [...basicMajorKeys, 'website', ...nonClimbingMajorKeys];
export const isMajorKey = (key: string) =>
  majorKeys.includes(key) || isUrlKey(key);

const getUrlLabel = (key: string, index: number) =>
  index > 0 ? `${t('tags.website')} (${key.split(':')[1]})` : t('tags.website');

const getData = (
  numberOfWikimediaItems: number,
  tags: FeatureTags,
  usedKeys: string[],
) => {
  const urlKeys = [...getUrlKeys(usedKeys), getNextUrlKey(usedKeys)];
  // Third-party pages belong to `url`, so `website` is only kept editable.
  const hasWebsite = usedKeys.includes('website');
  const isClimbingCragOrArea = isClimbingCragOrAreaFn(tags);
  const isClimbingRoute = isClimbingRouteFn(tags);
  const isClimbing = isClimbingCragOrArea || isClimbingRoute;

  const wikimediaCommonTags = Array(numberOfWikimediaItems)
    .fill('')
    .reduce((acc, _, index) => {
      const key = getWikimediaCommonsKey(index);
      const value =
        index > 0 ? `${t('tags.photo')} (${index + 1})` : t('tags.photo');
      return { ...acc, [key]: value };
    }, {});

  return {
    keys: [
      ...basicMajorKeys,
      ...urlKeys,
      ...(hasWebsite ? ['website'] : []),
      ...(isClimbing ? [] : nonClimbingMajorKeys),
      ...Object.keys(wikimediaCommonTags),
      ...(isClimbingRoute ? climbingRouteMajorKeys : []),
    ],
    names: {
      name: t('tags.name'),
      description: t('tags.description'),
      ...Object.fromEntries(urlKeys.map((k, i) => [k, getUrlLabel(k, i)])),
      website: t('tags.official_website'),
      ...(isClimbing
        ? {}
        : {
            phone: t('tags.phone'),
            opening_hours: t('tags.opening_hours'),
          }),
      ...wikimediaCommonTags,
      ...(isClimbingRoute
        ? {
            author: t('tags.author'),
            'climbing:length': t('tags.climbing_length'),
          }
        : {}),
    },
  };
};

const getMajorKeyHelperText = (k: string) => {
  if (k === 'description') {
    return t('editdialog.description_helper_text');
  }
  return undefined;
};

const hasTagForMajorKey = (k: string, tags: FeatureTags) => {
  if (k === 'description') {
    return Object.keys(tags).some(isDescriptionKey);
  }
  if (k === 'name') {
    return Object.keys(tags).some(isNameKey);
  }
  return !!tags[k];
};

// urls stay together, other fields are added to the end
const addMajorKey = (activeKeys: string[], key: string) => {
  const lastUrl = isUrlKey(key) ? activeKeys.findLastIndex(isUrlKey) : -1;
  return lastUrl === -1
    ? [...activeKeys, key]
    : activeKeys.toSpliced(lastUrl + 1, 0, key);
};

export const MajorKeysEditor: React.FC = () => {
  const { focusTag } = useEditDialogContext();
  const { tags: currentTags } = useCurrentItem();
  const { isMulti, targets, tags: sharedTags, mixed, setTag } = useMultiEdit();
  const tags = isMulti ? sharedTags : currentTags;

  const nextWikimediaCommonsIndex = getNextWikimediaCommonsIndex(currentTags);

  const tagKeys = [
    ...Object.keys(tags),
    ...(isMulti ? Object.keys(mixed) : []),
  ];
  const getCurrentData = (activeKeys: string[]) => {
    const result = getData(nextWikimediaCommonsIndex + 1, currentTags, [
      ...tagKeys,
      ...activeKeys,
    ]);
    return isMulti
      ? {
          ...result,
          keys: result.keys.filter((k) => !isWikimediaCommonsFileSlotKey(k)),
        }
      : result;
  };

  const [activeMajorKeys, setActiveMajorKeys] = useState(() =>
    getCurrentData([]).keys.filter((k) => hasTagForMajorKey(k, tags)),
  );
  const data = getCurrentData(activeMajorKeys);

  // the next url is offered once the previous ones are filled in
  const hasEmptyUrl = activeMajorKeys.some(
    (k) => isUrlKey(k) && !tags[k] && !(isMulti && mixed[k]),
  );
  const inactiveMajorKeys = data.keys.filter(
    (k) =>
      (!activeMajorKeys.includes(k) && !(isUrlKey(k) && hasEmptyUrl)) ||
      k === getWikimediaCommonsKey(nextWikimediaCommonsIndex + 1),
  );

  const removeUrl = (removedKey: string) => {
    const newKeys = getUrlKeysAfterRemoval(
      [...tagKeys, ...activeMajorKeys],
      removedKey,
    );
    const rename = (key: string) => newKeys[key] ?? key;
    targets.forEach((item) => {
      item.setTagsEntries((prev) =>
        prev
          .filter(([key]) => key !== removedKey)
          .map(([key, value]) => [rename(key), value]),
      );
    });
    setActiveMajorKeys((prev) =>
      prev.filter((key) => key !== removedKey).map(rename),
    );
  };

  useEffect(() => {
    if (focusTag === 'name' && !activeMajorKeys.includes('name')) {
      setActiveMajorKeys((arr) => [...arr, 'name']);
    }
    if (
      typeof focusTag === 'string' &&
      isWikimediaCommonsFileSlotKey(focusTag) &&
      !activeMajorKeys.includes(focusTag)
    ) {
      setActiveMajorKeys((arr) => [...arr, focusTag]);
    }
  }, [activeMajorKeys, focusTag]);

  const mixedSignature = Object.keys(mixed).join('\0');
  const dataKeySignature = data.keys.join('\0');
  useEffect(() => {
    if (!isMulti) return;
    const relevant = data.keys.filter(
      (k) =>
        sharedTags[k] !== undefined ||
        Object.prototype.hasOwnProperty.call(mixed, k),
    );
    setActiveMajorKeys((prev) => {
      const next = [...new Set([...prev, ...relevant])];
      if (
        next.length === prev.length &&
        next.every((key, index) => key === prev[index])
      ) {
        return prev;
      }
      return next;
    });
    // Signatures stand in for `data.keys` / `mixed`, which are new objects
    // on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMulti, mixedSignature, dataKeySignature]);

  return (
    <Box
      sx={{
        mb: 3,
      }}
    >
      <MajorKeysFieldList
        data={data}
        tags={tags}
        activeMajorKeys={activeMajorKeys}
        setActiveMajorKeys={setActiveMajorKeys}
        focusTag={focusTag}
        setTag={setTag}
        onRemoveUrl={removeUrl}
        getHelperText={getMajorKeyHelperText}
        isMulti={isMulti}
        mixed={mixed}
      />

      <MajorKeysInactivePicker
        inactiveMajorKeys={inactiveMajorKeys}
        names={data.names}
        onAdd={(k) => setActiveMajorKeys((arr) => addMajorKey(arr, k))}
      />
      {isMulti ? null : (
        <EditDialogUploadHost
          activeMajorKeys={activeMajorKeys}
          setActiveMajorKeys={setActiveMajorKeys}
        />
      )}
    </Box>
  );
};
