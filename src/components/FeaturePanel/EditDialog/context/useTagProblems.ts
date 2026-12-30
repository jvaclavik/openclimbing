import { useMemo } from 'react';
import { getApiId } from '../../../../services/helpers';
import type { ChangeProblem } from '../../../../services/recent-changes/types';
import {
  sortProblems,
  validateTags,
} from '../../../../services/recent-changes/validateTags';
import { DataItem } from './types';
import { useSelectedEditItems } from './useMultiEdit';

type ValidatedItem = Pick<DataItem, 'shortId' | 'tagsEntries' | 'toBeDeleted'>;

const getItemProblems = (item: ValidatedItem): ChangeProblem[] => {
  if (item.toBeDeleted) return [];
  // empty tags are not saved, see getModifiedFlag()
  const tags = Object.fromEntries(item.tagsEntries.filter(([k, v]) => k && v));
  return validateTags(tags, getApiId(item.shortId).type);
};

/** The same problems Recent changes would report once the items are saved. */
export const getTagProblems = (items: ValidatedItem[]): ChangeProblem[] => {
  const unique = new Map<string, ChangeProblem>();
  items.flatMap(getItemProblems).forEach((problem) => {
    const id = `${problem.id}-${problem.key}`;
    if (!unique.has(id)) unique.set(id, problem);
  });
  return sortProblems([...unique.values()]);
};

export const useTagProblems = (): ChangeProblem[] => {
  const items = useSelectedEditItems();
  return useMemo(() => getTagProblems(items), [items]);
};
