import React from 'react';
import { renderToString } from 'react-dom/server';
import { render, screen } from '@testing-library/react';
import Router from 'next/router';
import { EditDialogProvider, useEditDialogContext } from '../EditDialogContext';

jest.mock('next/router', () => ({
  __esModule: true,
  default: { query: {} },
}));

const State = () => <p>{useEditDialogContext().opened ? 'open' : 'closed'}</p>;
const app = (
  <EditDialogProvider>
    <State />
  </EditDialogProvider>
);

describe('EditDialogProvider', () => {
  it('opens by the edit URL, but only after hydration', () => {
    Router.query = { all: ['node', '1', 'edit'] };
    const consoleError = jest.spyOn(console, 'error');
    const container = document.createElement('div');
    document.body.appendChild(container);
    container.innerHTML = renderToString(app);
    expect(container.textContent).toBe('closed');

    render(app, { container, hydrate: true });
    expect(screen.getByText('open')).toBeTruthy();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('stays closed on the feature URL', () => {
    Router.query = { all: ['node', '1'] };
    render(app);
    expect(screen.getByText('closed')).toBeTruthy();
  });
});
