import React from 'react';
import { ThemeProvider } from '@emotion/react';
import { createTheme } from '@mui/material';
import {
  fireEvent,
  render,
  screen,
  waitForElementToBeRemoved,
} from '@testing-library/react';
import { SnackbarProvider, useSnackbar } from '../SnackbarContext';

jest.mock('../../../services/intl', () => ({
  t: (key: string) => key,
}));

const Opener = ({ action }: { action?: React.ReactNode }) => {
  const { showToast } = useSnackbar();
  return (
    <button onClick={() => showToast('Saved', 'success', action)}>go</button>
  );
};

const openToast = (action?: React.ReactNode) => {
  render(
    <ThemeProvider theme={createTheme()}>
      <SnackbarProvider>
        <Opener action={action} />
      </SnackbarProvider>
    </ThemeProvider>,
  );
  fireEvent.click(screen.getByText('go'));
};

describe('SnackbarProvider', () => {
  it('has a cross without an action', async () => {
    openToast();
    fireEvent.click(screen.getByLabelText('uploaddialog.close'));
    await waitForElementToBeRemoved(() => screen.queryByText('Saved'));
  });

  it('has a cross also next to an action', async () => {
    openToast(<span>Edit</span>);
    expect(screen.getByText('Edit')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('uploaddialog.close'));
    await waitForElementToBeRemoved(() => screen.queryByText('Saved'));
  });
});
