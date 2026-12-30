import React, { useEffect } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '@emotion/react';
import { createTheme } from '@mui/material';
import {
  EditContextProvider,
  useEditContext,
} from '../../../context/EditContext';
import { addEmptyOriginalState } from '../../../context/itemsHelpers';
import { MajorKeysEditor } from '../MajorKeysEditor';

jest.mock('../../../../helpers/EditDialogContext', () => ({
  useEditDialogContext: () => ({ opened: true, focusTag: false }),
}));
jest.mock('../../../EditDialogUploadHost', () => ({
  EditDialogUploadHost: () => null,
}));
jest.mock('../DescriptionEditor', () => ({
  ...jest.requireActual('../DescriptionEditor'),
  NameEditor: () => null,
}));

type Tags = Record<string, string>;
let context: ReturnType<typeof useEditContext>;

const Editor = ({ tagsOfItems }: { tagsOfItems: Tags[] }) => {
  context = useEditContext();
  useEffect(() => {
    tagsOfItems.forEach((tags, i) =>
      context.addItem(
        addEmptyOriginalState({
          shortId: `n${i + 1}`,
          version: 1,
          tagsEntries: Object.entries(tags),
          toBeDeleted: false,
          nodeLonLat: [14, 50],
          sections: [],
        }),
      ),
    );
    context.setCurrent('n1');
    context.setSelectedIds(tagsOfItems.map((_, i) => `n${i + 1}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return context.items.length ? <MajorKeysEditor /> : null;
};

const renderEditor = (...tagsOfItems: Tags[]) =>
  render(
    <ThemeProvider theme={createTheme()}>
      <EditContextProvider>
        <Editor tagsOfItems={tagsOfItems} />
      </EditContextProvider>
    </ThemeProvider>,
  );

const crag = { climbing: 'crag', name: 'Crag' };
const field = (key: string) =>
  document.querySelector<HTMLInputElement>(`input[name="${key}"]`);
const addButton = (label: string) =>
  screen.queryByRole('button', { name: label });
const type = (key: string, value: string) =>
  fireEvent.change(field(key), { target: { value } });
const removeButtons = () =>
  screen.getAllByRole('button', { name: 'editdialog.remove' });

describe('MajorKeysEditor urls', () => {
  it('adds more pages to url, url:2', () => {
    renderEditor(crag);
    expect(addButton('tags.official_website')).toBeNull();

    fireEvent.click(addButton('tags.website'));
    expect(addButton('tags.website (2)')).toBeNull(); // the first one is empty
    type('url', 'https://a.cz');
    fireEvent.click(addButton('tags.website (2)'));
    type('url:2', 'https://b.cz');

    expect(addButton('tags.website (3)')).toBeTruthy();
    expect(context.items[0].tags).toEqual({
      ...crag,
      url: 'https://a.cz',
      'url:2': 'https://b.cz',
    });
  });

  it('keeps an existing website editable', () => {
    renderEditor({ ...crag, website: 'https://official.cz' });
    expect(field('website').value).toBe('https://official.cz');
    expect(addButton('tags.website')).toBeTruthy();

    type('website', '');
    expect(field('website').value).toBe('');
  });

  it('renumbers the pages after removal', () => {
    renderEditor({
      ...crag,
      url: 'https://a.cz',
      'url:2': 'https://b.cz',
      'url:3': 'https://c.cz',
    });
    fireEvent.click(removeButtons()[0]);

    expect(context.items[0].tags).toEqual({
      ...crag,
      url: 'https://b.cz',
      'url:2': 'https://c.cz',
    });
    expect(field('url').value).toBe('https://b.cz');
    expect(field('url:2').value).toBe('https://c.cz');
    expect(field('url:3')).toBeNull();
  });

  it('edits the pages of all selected items', () => {
    renderEditor(
      { ...crag, url: 'https://a.cz' },
      { ...crag, url: 'https://b.cz' },
    );
    const urls = () => context.items.map(({ tags }) => tags.url);
    expect(addButton('tags.website (2)')).toBeTruthy();

    act(() => {
      type('url', 'https://c.cz');
    });
    expect(urls()).toEqual(['https://c.cz', 'https://c.cz']);

    fireEvent.click(removeButtons()[0]);
    expect(urls()).toEqual([undefined, undefined]);
  });
});
