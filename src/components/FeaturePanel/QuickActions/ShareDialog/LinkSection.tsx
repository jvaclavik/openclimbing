import styled from '@emotion/styled';
import {
  Box,
  Checkbox,
  FormControlLabel,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import {
  canShareWithLangPrefix,
  getFullOsmappLink,
  getShortLink,
  withLangPrefix,
} from '../../../../services/helpers';
import { intl, t } from '../../../../services/intl';
import { Setter } from '../../../../types';
import { useMobileMode } from '../../../helpers';
import { useFeatureContext } from '../../../utils/FeatureContext';
import { ActionButtons } from './ActionButtons';
import { QrCode } from './QrCode';
const getProjectLogo = () => '/openclimbing/logo/openclimbing_64.png';

const useProjectLink = (short: boolean, includeLang: boolean) => {
  const { feature } = useFeatureContext();
  const link = short ? getShortLink(feature) : getFullOsmappLink(feature);
  return includeLang ? withLangPrefix(link, intl.lang) : link;
};

const StyledTextField = styled(TextField)`
  .MuiOutlinedInput-root {
    font-family: monospace;
    font-size: 0.875rem;
  }
`;

const checkboxSx = {
  paddingLeft: 1,
  '& .MuiFormControlLabel-label': { fontSize: '0.875rem' },
};

type ShortenCheckboxProps = {
  short: boolean;
  setShort: Setter<boolean>;
};
const ShortenCheckbox = ({ short, setShort }: ShortenCheckboxProps) => {
  const handleClick = ({ target }) => {
    setShort(target.checked);
  };

  return (
    <FormControlLabel
      control={<Checkbox checked={short} onChange={handleClick} size="small" />}
      label={t('sharedialog.shortened_link')}
      sx={checkboxSx}
    />
  );
};

type LangCheckboxProps = {
  includeLang: boolean;
  setIncludeLang: Setter<boolean>;
};
const LangCheckbox = ({ includeLang, setIncludeLang }: LangCheckboxProps) => {
  const handleClick = ({ target }) => {
    setIncludeLang(target.checked);
  };

  return (
    <FormControlLabel
      control={
        <Checkbox checked={includeLang} onChange={handleClick} size="small" />
      }
      label={t('sharedialog.include_language')}
      sx={checkboxSx}
    />
  );
};

export const LinkSection = () => {
  const { feature } = useFeatureContext();
  const supportsShortUrl = !feature.point;
  const supportsLangPrefix = canShareWithLangPrefix(intl.lang);
  const [short, setShort] = useState(false);
  const [includeLang, setIncludeLang] = useState(true);
  const link = useProjectLink(short, includeLang && supportsLangPrefix) ?? '';

  return (
    <>
      <Box
        sx={{
          mb: 2,
        }}
      >
        <Typography variant="overline">{t('sharedialog.link')}</Typography>
        <Stack spacing={0}>
          <StyledTextField
            fullWidth
            value={link}
            variant="outlined"
            size={useMobileMode() ? 'small' : 'medium'}
          />
          <Stack
            direction="row"
            sx={{
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            {supportsShortUrl && (
              <ShortenCheckbox short={short} setShort={setShort} />
            )}
            {supportsLangPrefix && (
              <LangCheckbox
                includeLang={includeLang}
                setIncludeLang={setIncludeLang}
              />
            )}
            <div style={{ flex: 1 }} />

            <ActionButtons payload={link} type="url" />
          </Stack>
        </Stack>
      </Box>
      <QrCode payload={link} image={getProjectLogo()} />
    </>
  );
};
