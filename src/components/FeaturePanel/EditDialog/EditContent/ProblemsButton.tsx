import React from 'react';
import { flushSync } from 'react-dom';
import { IconButton } from '@mui/material';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { hasErrors } from '../../../../services/recent-changes/validateTags';
import {
  problemsCountLabel,
  ProblemTooltip,
} from '../../../RecentChangesPanel/ProblemList';
import { useEditContext } from '../context/EditContext';
import { useSelectedEditItems } from '../context/useMultiEdit';
import { useDialogProblems } from '../context/useTagProblems';
import { TAGS_EDITOR_ID } from './FeatureEditSection/TagsEditor/TagsEditor';

const scrollToFirstProblem = () => {
  const editor = document.getElementById(TAGS_EDITOR_ID);
  const input = editor?.querySelector<HTMLElement>('[aria-invalid="true"]');
  if (input) {
    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    input.focus({ preventScroll: true });
  } else {
    // problems without an input, e.g. a missing tag, are listed at the top
    editor?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

export const ProblemsButton = () => {
  const { items, current, setCurrent } = useEditContext();
  const selected = useSelectedEditItems();
  const { problems, itemToFix } = useDialogProblems();

  if (!itemToFix) return null;

  const showInTagsEditor = () => {
    // a multi-selection is edited together, in the sections of the current item
    const shown = selected.includes(itemToFix)
      ? items.find(({ shortId }) => shortId === current)
      : itemToFix;

    flushSync(() => {
      setCurrent(shown.shortId);
      shown.setSections((prev) =>
        prev.includes('tags') ? prev : [...prev, 'tags'],
      );
    });
    // the section gets its full height only after the next frame
    requestAnimationFrame(() => requestAnimationFrame(scrollToFirstProblem));
  };

  const isError = hasErrors(problems);
  return (
    <ProblemTooltip problems={problems}>
      <IconButton
        color={isError ? 'error' : 'warning'}
        aria-label={problemsCountLabel(problems)}
        onClick={showInTagsEditor}
      >
        {isError ? <ErrorOutlineIcon /> : <WarningAmberIcon />}
      </IconButton>
    </ProblemTooltip>
  );
};
