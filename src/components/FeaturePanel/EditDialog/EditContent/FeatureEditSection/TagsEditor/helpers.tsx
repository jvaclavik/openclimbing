import React from 'react';
import styled from '@emotion/styled';
import { Tooltip } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';

/**
 * This is replacement for MUI's TextField,
 * it was rendering 4 seconds for 200 tags.
 * (eg  node/1601837931)
 */
export const FastInput = styled.input<{ error?: boolean }>`
  display: block;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  height: 32px;
  padding: 0 8px;
  font-size: 13px;
  color: ${({ theme }) => theme.palette.text.primary};
  background-color: ${({ theme }) => theme.palette.background.paper};
  border: 1px solid ${({ theme }) => theme.palette.action.disabled};
  border-radius: 4px;

  ${({ error, theme }) =>
    error &&
    `padding-right: 35px;
    border-color: ${theme.palette.warning.main};`}

  &::placeholder {
    font-style: italic;
  }

  &:hover {
    border-color: ${({ theme }) => theme.palette.secondary.main};
  }
  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.palette.primary.main};
    border-width: 2px;
  }

  transition: border-color 0.2s;
  -webkit-tap-highlight-color: transparent;
  -webkit-animation-name: mui-auto-fill-cancel;
  animation-name: mui-auto-fill-cancel;
  -webkit-animation-duration: 10ms;
  animation-duration: 10ms;
`;

const InputWrapper = styled.div`
  position: relative;
  flex: 1;
  min-width: 0;
`;

const InputWarningIcon = styled(WarningIcon)`
  position: absolute;
  top: 6px;
  right: 8px;
  font-size: 20px;
`;

type ValidatedInputProps = React.ComponentProps<typeof FastInput> & {
  errorMessage?: string;
};

/** The input stays mounted when the error changes, so it keeps the focus. */
export const ValidatedInput = ({
  errorMessage,
  error = !!errorMessage,
  ...props
}: ValidatedInputProps) => (
  <InputWrapper>
    <FastInput {...props} error={error} aria-invalid={error} />
    {error && (
      <Tooltip title={errorMessage ?? ''} enterTouchDelay={0}>
        <InputWarningIcon color="warning" role="img" aria-hidden={false} />
      </Tooltip>
    )}
  </InputWrapper>
);
