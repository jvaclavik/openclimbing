import { useCallback, useEffect, useRef } from 'react';
import omit from 'lodash/omit';
import { useRouter } from 'next/router';
import { fetchSchemaTranslations } from '../../../services/tagging/translations';
import { reserveNewIds } from '../../../services/getCoordsFeature';
import { getApiId, getOsmappLink } from '../../../services/helpers';
import {
  consumeLoginDraft,
  hasLoginDraft,
  registerLoginDraft,
} from '../../../services/osm/auth/loginDrafts';
import { Feature } from '../../../services/types';
import { useEditContext } from './context/EditContext';
import { DataItem } from './context/types';
import { useEditDialogFeature } from './utils';

type EditDraft = {
  items: DataItem[];
  current: string;
  comment: string;
  location: string;
  activeCragId: string;
};

// The setters are dropped by JSON.stringify
const DERIVED_KEYS = ['tags', 'presetKey', 'presetLabel', 'modified'];

// A new crag is placed without changing the URL, see AddNewCragContext
const getReturnPath = (feature: Feature, locale?: string) => {
  if (!feature.point) return undefined;
  const prefix = locale && locale !== 'default' ? `/${locale}` : '';
  return `${prefix}${getOsmappLink(feature)}`;
};

/** Carries the edit session over the OSM login redirect. */
export const useEditLoginDraft = () => {
  const { locale } = useRouter();
  const { feature } = useEditDialogFeature();
  const {
    items,
    current,
    comment,
    location,
    activeCragId,
    successInfo,
    addItem,
    setCurrent,
    setComment,
    setLocation,
    setActiveCragId,
  } = useEditContext();

  const collectRef = useRef<Parameters<typeof registerLoginDraft>[1]>();
  collectRef.current = () => {
    if (!current || successInfo) return undefined;
    const data: EditDraft = {
      items: items.map((item) => omit(item, DERIVED_KEYS) as DataItem),
      current,
      comment,
      location,
      activeCragId,
    };
    return { data, returnPath: getReturnPath(feature, locale) };
  };
  useEffect(
    () => registerLoginDraft('editDialog', () => collectRef.current()),
    [],
  );

  return useCallback(async (): Promise<boolean> => {
    if (!hasLoginDraft('editDialog')) return false;
    await fetchSchemaTranslations(); // needed for preset labels
    const draft = consumeLoginDraft<EditDraft>('editDialog');
    if (!draft) return false;

    reserveNewIds(draft.items.map(({ shortId }) => getApiId(shortId).id));
    draft.items.forEach(addItem);
    setComment(draft.comment);
    setLocation(draft.location);
    setActiveCragId(draft.activeCragId);
    setCurrent(draft.current);
    return true;
  }, [addItem, setActiveCragId, setComment, setCurrent, setLocation]);
};
