import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '@emotion/react';
import { createTheme } from '@mui/material';
import { TickStyleWizard } from '../TickStyleWizard';

jest.mock('../../../../../services/intl', () => ({
  t: (key: string) => key,
}));

const lightTheme = createTheme();

const click = (key: string) =>
  fireEvent.click(screen.getByText(`tick.wizard.${key}`));

const openWizard = () => {
  const onSelect = jest.fn();
  render(
    <ThemeProvider theme={lightTheme}>
      <TickStyleWizard onSelect={onSelect} />
    </ThemeProvider>,
  );
  click('toggle');
  return onSelect;
};

describe('TickStyleWizard', () => {
  it.each([
    ['RK', ['a_clean_no', 'a_nohand_yes']],
    ['AF', ['a_clean_no', 'a_nohand_no', 'a_top_free']],
    ['RX', ['a_clean_no', 'a_nohand_no', 'a_top_aid']],
    ['PF', ['a_clean_no', 'a_nohand_no', 'a_top_no', 'a_all_moves_yes']],
    ['PJ', ['a_clean_no', 'a_nohand_no', 'a_top_no', 'a_all_moves_no']],
    ['TR', ['a_clean_yes', 'a_method_tr']],
    ['FS', ['a_clean_yes', 'a_method_solo']],
    [
      'OS',
      [
        'a_clean_yes',
        'a_method_lead',
        'a_preplaced_no',
        'a_first_attempt_yes',
        'a_beta_no',
      ],
    ],
    [
      'PP',
      ['a_clean_yes', 'a_method_lead', 'a_preplaced_yes', 'a_first_attempt_no'],
    ],
  ])('leads to %s', (style, path) => {
    const onSelect = openWizard();
    path.forEach(click);
    click('apply');
    expect(onSelect).toHaveBeenCalledWith(style);
  });

  it('goes back one question at a time', () => {
    openWizard();
    ['a_clean_no', 'a_nohand_no', 'a_top_free', 'back'].forEach(click);
    expect(screen.getByText('tick.wizard.q_top')).toBeTruthy();
    click('back');
    expect(screen.getByText('tick.wizard.q_nohand')).toBeTruthy();
    click('back');
    expect(screen.getByText('tick.wizard.q_clean')).toBeTruthy();
    expect(screen.queryByText('tick.wizard.back')).toBeNull();
  });
});
