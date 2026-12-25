import React from 'react';
import { ThemeProvider } from '@mui/material';
import { fireEvent, render, screen } from '@testing-library/react';
import { createTheme } from '@mui/material/styles';
import { Drawer } from '../Drawer';

const SHEET_HEIGHT = 800;

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
    configurable: true,
    get: () => SHEET_HEIGHT,
  });
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
    configurable: true,
    get: () => SHEET_HEIGHT * 3,
  });
});

afterAll(() => {
  delete (HTMLElement.prototype as any).clientHeight;
  delete (HTMLElement.prototype as any).scrollHeight;
});

const renderDrawer = () => {
  const { container } = render(
    <ThemeProvider theme={createTheme()}>
      <Drawer topOffset={8} className="sheet" defaultSnap="full">
        <div data-testid="nested" style={{ overflowY: 'auto' }}>
          <svg data-testid="svg" />
        </div>
      </Drawer>
    </ThemeProvider>,
  );
  // jsdom doesn't expand the `overflow` shorthand into overflowY
  container.querySelector('main').style.overflowY = 'auto';
  return container.querySelector<HTMLElement>('.sheet');
};

const touch = (clientY: number) => ({ touches: [{ clientX: 100, clientY }] });

const pullDown = (target: Element, onMove?: () => void) => {
  fireEvent.touchStart(target, touch(100));
  fireEvent.touchMove(target, touch(110));
  onMove?.();
  fireEvent.touchMove(target, touch(250));
  fireEvent.touchMove(target, touch(500));
  fireEvent.touchEnd(target);
};

const FULL = 'translate3d(0, 0px, 0)';

describe('Drawer gesture', () => {
  it('collapses when pulled down with everything at the top', () => {
    const sheet = renderDrawer();
    pullDown(screen.getByTestId('svg'));
    expect(sheet.style.transform).not.toBe(FULL);
  });

  it('does not collapse while the drawer content is scrolled', () => {
    const sheet = renderDrawer();
    sheet.querySelector('main').scrollTop = 300;
    pullDown(screen.getByTestId('svg'));
    expect(sheet.style.transform).toBe(FULL);
  });

  it('does not collapse while a nested scroller is scrolled', () => {
    const sheet = renderDrawer();
    screen.getByTestId('nested').scrollTop = 300;
    pullDown(screen.getByTestId('svg'));
    expect(sheet.style.transform).toBe(FULL);
  });

  it('does not collapse when the scroll reaches the top mid-gesture', () => {
    const sheet = renderDrawer();
    const content = sheet.querySelector('main');
    content.scrollTop = 50;
    pullDown(screen.getByTestId('svg'), () => {
      content.scrollTop = 0;
    });
    expect(sheet.style.transform).toBe(FULL);
  });

  it('returns to full after a slow short pull', () => {
    const sheet = renderDrawer();
    const target = screen.getByTestId('svg');
    const now = jest.spyOn(Event.prototype, 'timeStamp', 'get');
    [0, 1000, 2000].forEach((time, i) => {
      now.mockReturnValue(time);
      const type = i === 0 ? fireEvent.touchStart : fireEvent.touchMove;
      type(target, touch(100 + i * 50));
    });
    expect(sheet.style.transform).not.toBe(FULL);
    fireEvent.touchEnd(target);
    now.mockRestore();
    expect(sheet.style.transform).toBe(FULL);
  });
});
