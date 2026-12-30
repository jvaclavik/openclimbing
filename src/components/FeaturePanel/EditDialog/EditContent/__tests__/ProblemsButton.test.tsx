import React, { useEffect } from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { EditContextProvider, useEditContext } from '../../context/EditContext';
import { addEmptyOriginalState } from '../../context/itemsHelpers';
import { ProblemsButton } from '../ProblemsButton';

jest.mock('../../../helpers/EditDialogContext', () => ({
  useEditDialogContext: () => ({ opened: true }),
}));
jest.mock('../FeatureEditSection/TagsEditor/TagsEditor', () => ({
  TAGS_EDITOR_ID: 'tags',
}));

const valid = {
  climbing: 'route',
  name: 'Route',
  'climbing:grade:uiaa': '6',
};
const newItem = (shortId: string, tags: Record<string, string>) =>
  addEmptyOriginalState({
    shortId,
    version: undefined,
    tagsEntries: Object.entries(tags),
    toBeDeleted: false,
    nodeLonLat: [14, 50],
    sections: [],
  });

let context: ReturnType<typeof useEditContext>;
const Dialog = ({ second }: { second: Record<string, string> }) => {
  context = useEditContext();
  useEffect(() => {
    context.addItem(newItem('n-1', valid));
    context.addItem(newItem('n-2', second));
    context.setCurrent('n-1');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <ProblemsButton />;
};
const renderDialog = (second: Record<string, string>) =>
  render(
    <EditContextProvider>
      <Dialog second={second} />
    </EditContextProvider>,
  );

describe('ProblemsButton', () => {
  it('is hidden when all items are valid', () => {
    renderDialog(valid);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('opens all tags of the item with the problem', () => {
    renderDialog({ ...valid, 'climbing:length': 'abc' });
    fireEvent.click(screen.getByRole('button'));

    expect(context.current).toBe('n-2');
    expect(context.selectedIds).toEqual(['n-2']);
    expect(context.items.map(({ sections }) => sections)).toEqual([
      [],
      ['tags'],
    ]);
  });

  it('focuses the invalid input', async () => {
    const scrollIntoView = jest.fn();
    window.HTMLElement.prototype.scrollIntoView = scrollIntoView;
    render(
      <div id="tags">
        <input />
        <input aria-invalid="true" data-testid="invalid" />
      </div>,
    );
    renderDialog({ ...valid, 'climbing:length': 'abc' });
    fireEvent.click(screen.getByRole('button'));

    const input = screen.getByTestId('invalid');
    await waitFor(() => expect(document.activeElement).toBe(input));
    expect(scrollIntoView.mock.contexts).toContain(input);
  });

  it('keeps the multi-selection which has the problem', () => {
    renderDialog({ ...valid, 'climbing:length': 'abc' });
    act(() => context.setSelectedIds(['n-1', 'n-2']));
    fireEvent.click(screen.getByRole('button'));

    expect(context.current).toBe('n-1');
    expect(context.selectedIds).toEqual(['n-1', 'n-2']);
    expect(context.items[0].sections).toEqual(['tags']);
  });
});
