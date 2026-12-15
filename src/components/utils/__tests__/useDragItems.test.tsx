import { fireEvent, render, screen } from '@testing-library/react';
import { useDragItems } from '../useDragItems';

const Harness = () => {
  const { handleDragStart, handleDragEnd } = useDragItems<string>({
    initialItems: ['wikimedia_commons:5'],
    moveItems: () => {},
  });

  return (
    <div>
      <div
        data-testid="handle"
        draggable
        onDragStart={(e) =>
          handleDragStart(e, { id: 4, content: 'wikimedia_commons:5' })
        }
        onDragEnd={handleDragEnd}
      />
      <input data-testid="name" defaultValue="Escalera Arabe" />
    </div>
  );
};

const dataTransfer = () => {
  const store: Record<string, string> = {};
  return {
    store,
    effectAllowed: 'none',
    setData(type: string, value: string) {
      store[type] = value;
    },
  };
};

describe('useDragItems', () => {
  it('does not put the dragged item into text/plain', () => {
    render(<Harness />);
    const transfer = dataTransfer();

    fireEvent.dragStart(screen.getByTestId('handle'), {
      dataTransfer: transfer,
    });

    expect(transfer.store['text/plain']).toBe('');
    expect(JSON.stringify(transfer.store)).not.toContain('wikimedia_commons:5');
  });

  it('cancels a drop onto a text field so the name is not overwritten', () => {
    render(<Harness />);
    fireEvent.dragStart(screen.getByTestId('handle'), {
      dataTransfer: dataTransfer(),
    });

    const drop = new Event('drop', { bubbles: true, cancelable: true });
    screen.getByTestId('name').dispatchEvent(drop);

    expect(drop.defaultPrevented).toBe(true);
  });

  it('stops cancelling drops after the drag ends', () => {
    render(<Harness />);
    const handle = screen.getByTestId('handle');
    fireEvent.dragStart(handle, { dataTransfer: dataTransfer() });
    fireEvent.dragEnd(handle);

    const drop = new Event('drop', { bubbles: true, cancelable: true });
    screen.getByTestId('name').dispatchEvent(drop);

    expect(drop.defaultPrevented).toBe(false);
  });
});
