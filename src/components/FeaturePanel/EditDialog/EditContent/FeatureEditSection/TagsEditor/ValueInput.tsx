import React, { ChangeEvent, FocusEvent, useRef, useState } from 'react';
import { useEditDialogContext } from '../../../../helpers/EditDialogContext';
import { IconButton, Stack } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { getInputTypeForKey } from '../../helpers';
import type { ChangeProblem } from '../../../../../../services/recent-changes/types';
import { getTagErrorMessage } from '../../../../../RecentChangesPanel/ProblemList';
import { FastInput } from './helpers';
import { useCurrentItem } from '../../../context/EditContext';

const useHidableDeleteButton = () => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [buttonShown, setButtonShown] = useState(false);
  const onInputFocus = () => setButtonShown(true);
  const onInputBlur = (e: FocusEvent<HTMLInputElement>) => {
    if (e.relatedTarget !== buttonRef.current) {
      setButtonShown(false);
    }
  };
  const onButtonBlur = () => setButtonShown(false);

  return {
    shown: buttonShown,
    onInputFocus,
    onInputBlur,
    onBlur: onButtonBlur,
    ref: buttonRef,
  };
};

type DeleteButtonProps = {
  deleteButton: ReturnType<typeof useHidableDeleteButton>;
  index: number;
};
const DeleteButton = ({ deleteButton, index }: DeleteButtonProps) => {
  const { setTagsEntries } = useCurrentItem();
  const onClick = () => {
    setTagsEntries((state) => state.toSpliced(index, 1));
  };

  if (!deleteButton.shown) {
    return null;
  }
  return (
    <IconButton
      size="small"
      onClick={onClick}
      onBlur={deleteButton.onBlur}
      ref={deleteButton.ref}
    >
      <DeleteIcon fontSize="small" />
    </IconButton>
  );
};

type Props = { index: number; problems: ChangeProblem[] };
export const ValueInput = ({ index, problems }: Props) => {
  const { focusTag } = useEditDialogContext();
  const { tagsEntries, setTagsEntries } = useCurrentItem();
  const [currentKey, currentValue] = tagsEntries[index];

  const errorMessage = getTagErrorMessage(problems, currentKey);
  const deleteButton = useHidableDeleteButton();

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setTagsEntries((state) =>
      state.map(([key, value], idx) =>
        idx === index ? [key, e.target.value] : [key, value],
      ),
    );
  };

  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{
        alignItems: 'center',
      }}
    >
      <FastInput
        type={getInputTypeForKey(currentKey)}
        value={currentValue}
        error={!!errorMessage}
        title={errorMessage}
        onChange={handleChange}
        autoCapitalize="none"
        maxLength={255}
        autoFocus={focusTag === currentKey}
        onFocus={deleteButton.onInputFocus}
        onBlur={deleteButton.onInputBlur}
      />
      <DeleteButton deleteButton={deleteButton} index={index} />
    </Stack>
  );
};
