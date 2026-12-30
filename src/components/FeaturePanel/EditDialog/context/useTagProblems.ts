import { useMemo } from 'react';
import { getApiId } from '../../../../services/helpers';
import type { ChangeProblem } from '../../../../services/recent-changes/types';
import {
  hasErrors,
  sortProblems,
  validateTags,
} from '../../../../services/recent-changes/validateTags';
import { DataItem, EditDataItem } from './types';
import { useEditContext } from './EditContext';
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

/**
 * Problems of everything that is being edited, even in the other tabs, and the
 * item to fix first: errors go before warnings, selected items before others.
 */
export const useDialogProblems = () => {
  const { items } = useEditContext();
  const selected = useSelectedEditItems();

  return useMemo(() => {
    const edited: EditDataItem[] = [
      ...selected,
      ...items.filter((item) => item.modified && !selected.includes(item)),
    ];
    return {
      problems: getTagProblems(edited),
      itemToFix:
        edited.find((item) => hasErrors(getItemProblems(item))) ??
        edited.find((item) => getItemProblems(item).length > 0),
    };
  }, [items, selected]);
};
