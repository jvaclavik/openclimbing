import styled from '@emotion/styled';
import DownloadIcon from '@mui/icons-material/Download';
import { Button, InputAdornment, Stack, TextField } from '@mui/material';
import React, { useState } from 'react';
import { t } from '../../../../../services/intl';
import { useLoadingState } from '../../../../utils/useLoadingState';
import { CharacterCount, getInputTypeForKey } from '../helpers';

const MAX_INPUT_LENGTH = 255;
const InputContainer = styled.div`
  position: relative;
`;

type TextFieldProps = {
  k: string;
  label: string;
  onChange: React.ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>;
  value?: string;
  placeholder?: string;
  pattern?: string;
  autoFocus?: boolean;
  error?: boolean;
  helperText?: string;
  errorText?: string;
  margin?: 'none' | 'dense' | 'normal';
  multiline?: boolean;
  size?: 'small' | 'medium';
  endAdornment?: React.ReactNode;
};

export const TextFieldWithCharacterCount = ({
  k,
  error,
  helperText,
  errorText,
  label,
  autoFocus,
  onChange,
  value,
  placeholder,
  pattern,
  margin = 'normal',
  multiline: multilineProp,
  size = 'medium',
  endAdornment,
}: TextFieldProps) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isValidationReadyToCheck, setIsValidationReadyToCheck] =
    useState(false);
  const inputType = getInputTypeForKey(k);
  const multiline = multilineProp ?? inputType === 'text';

  return (
    <InputContainer>
      <TextField
        error={isValidationReadyToCheck && error}
        label={label}
        type={inputType}
        multiline={multiline}
        value={value}
        variant="outlined"
        margin={margin}
        size={size}
        name={k}
        onChange={onChange}
        fullWidth
        autoFocus={autoFocus}
        placeholder={placeholder}
        sx={
          placeholder
            ? { '& .MuiInputBase-input::placeholder': { fontStyle: 'italic' } }
            : undefined
        }
        onFocus={() => setIsFocused(true)}
        onBlur={() => {
          setIsValidationReadyToCheck(true);
          setIsFocused(false);
        }}
        slotProps={{
          formHelperText: { component: 'div' },
          input: {
            endAdornment: endAdornment ? (
              <InputAdornment
                position="end"
                sx={{
                  maxHeight: 'none',
                  height: 'auto',
                  alignSelf: multiline ? 'flex-start' : 'center',
                  mt: multiline ? 0.5 : 0,
                }}
              >
                {endAdornment}
              </InputAdornment>
            ) : undefined,
          },

          htmlInput: {
            maxLength: MAX_INPUT_LENGTH,
            ...(pattern ? { pattern } : {}),
            ...(inputType === 'number' ? { min: 0, step: 1 } : {}),
          },
          inputLabel: { shrink: true },
        }}
        helperText={
          <Stack direction="row" spacing={1}>
            {errorText
              ? isValidationReadyToCheck
                ? errorText
                : helperText
              : helperText}
            <CharacterCount
              count={value?.length}
              max={MAX_INPUT_LENGTH}
              isInputFocused={isFocused}
            />
          </Stack>
        }
      />
    </InputContainer>
  );
};

type OpenAllButtonProps = {
  onClick: (e: React.MouseEvent) => Promise<void>;
};
export const OpenAllButton = ({ onClick }: OpenAllButtonProps) => {
  const { isLoading, startLoading, stopLoading } = useLoadingState();

  const handleClick = (e: React.MouseEvent) => {
    startLoading();
    onClick(e).then(() => {
      stopLoading();
    });
  };

  return (
    <Button
      size="small"
      color="secondary"
      startIcon={<DownloadIcon />}
      loading={isLoading}
      onClick={handleClick}
    >
      {t('editdialog.open_all')}
    </Button>
  );
};
