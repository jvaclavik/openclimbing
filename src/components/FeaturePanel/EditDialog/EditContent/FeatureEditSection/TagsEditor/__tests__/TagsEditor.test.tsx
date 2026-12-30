import React, { useEffect } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '@emotion/react';
import { createTheme } from '@mui/material';
import {
  EditContextProvider,
  useEditContext,
} from '../../../../context/EditContext';
import { addEmptyOriginalState } from '../../../../context/itemsHelpers';
import { TagsEditor } from '../TagsEditor';

jest.mock('../../../../../helpers/EditDialogContext', () => ({
  useEditDialogContext: () => ({ opened: true, focusTag: false }),
}));
jest.mock('../../OptionsEditor', () => ({ OptionsEditor: () => null }));
jest.mock('../../../CommentField', () => ({ CommentField: () => null }));
jest.mock('../../../DownloadEditButton', () => ({
  DownloadEditButton: () => null,
}));

const Editor = () => {
  const { addItem, setCurrent, items } = useEditContext();
  useEffect(() => {
    addItem(
      addEmptyOriginalState({
        shortId: 'n1',
        version: 1,
        tagsEntries: [
          ['climbing', 'route'],
          ['name', 'Route'],
          ['climbing:grade:french', '6a'],
          ['climbing:length', 'abc'],
        ],
        toBeDeleted: false,
        nodeLonLat: [14, 50],
        sections: ['tags'],
      }),
    );
    setCurrent('n1');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return items.length ? <TagsEditor /> : null;
};

describe('TagsEditor', () => {
  it('shows the problem until the value is fixed', () => {
    const message = 'recent_changes.problem.invalid_value';
    render(
      <ThemeProvider theme={createTheme()}>
        <EditContextProvider>
          <Editor />
        </EditContextProvider>
      </ThemeProvider>,
    );

    expect(screen.getByText(message)).toBeTruthy();
    const input = screen.getByDisplayValue('abc');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getAllByRole('img', { name: message })).toHaveLength(1);

    fireEvent.change(input, { target: { value: '12 m' } });
    expect(screen.queryByText(message)).toBeNull();
    expect(screen.queryByRole('img', { name: message })).toBeNull();
    expect(screen.getByDisplayValue('12 m')).toBe(input); // keeps the focus
  });
});
