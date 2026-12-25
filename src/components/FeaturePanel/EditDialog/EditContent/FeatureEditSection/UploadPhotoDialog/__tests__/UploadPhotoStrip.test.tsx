import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { UploadPhotoStrip } from '../UploadPhotoStrip';
import type { ReviewPhoto } from '../useUploadDialogState';

jest.mock('../../../../../../../services/intl', () => ({
  t: (key: string, params?: { current: number }) =>
    params ? `${key} ${params.current}` : key,
}));

beforeAll(() => {
  (URL as any).createObjectURL = jest.fn(() => 'blob:mock');
  (URL as any).revokeObjectURL = jest.fn();
});

const photos = [1, 2, 3].map((id) => ({
  id,
  prepared: { file: new File(['x'], `${id}.jpg`) },
})) as ReviewPhoto[];

const setup = (uploadedCount = 0, expand = true) => {
  const props = {
    onSelect: jest.fn(),
    onMove: jest.fn(),
    onAddFiles: jest.fn(),
  };
  render(
    <UploadPhotoStrip
      photos={photos}
      currentIndex={1}
      uploadedCount={uploadedCount}
      disabled={false}
      isAdding={false}
      {...props}
    />,
  );
  if (expand) {
    fireEvent.click(screen.getByText('uploaddialog.photo_order'));
  }
  return props;
};

const thumb = (position: number) =>
  screen.getByLabelText(`uploaddialog.photo_progress ${position}`);

describe('UploadPhotoStrip', () => {
  it('is collapsed by default, but photos can still be added', () => {
    setup(0, false);
    expect(screen.queryByLabelText(/photo_progress/)).toBeNull();
    expect(screen.getByText('uploaddialog.add_photos')).toBeTruthy();
  });

  it('moves the dragged photo over another one', () => {
    const { onMove } = setup();
    const dataTransfer = { setData: jest.fn() };
    fireEvent.dragStart(thumb(3), { dataTransfer });
    fireEvent.dragEnter(thumb(1), { dataTransfer });
    expect(onMove).toHaveBeenCalledWith(2, 0);
  });

  it('ignores files dragged from the desktop', () => {
    const { onMove } = setup();
    fireEvent.dragEnter(thumb(1), { dataTransfer: { types: ['Files'] } });
    expect(onMove).not.toHaveBeenCalled();
  });

  it('moves the current photo by buttons, but not before an uploaded one', () => {
    const { onMove } = setup(1);
    expect(screen.queryByLabelText('uploaddialog.move_earlier')).toBeNull();
    fireEvent.click(screen.getByLabelText('uploaddialog.move_later'));
    expect(onMove).toHaveBeenCalledWith(1, 2);
  });

  it('selects a clicked photo', () => {
    const { onSelect } = setup();
    fireEvent.click(thumb(3));
    expect(onSelect).toHaveBeenCalledWith(2);
  });
});
