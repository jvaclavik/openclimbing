import styled from '@emotion/styled';
import CloseIcon from '@mui/icons-material/Close';
import EditIcon from '@mui/icons-material/Edit';
import {
  IconButton,
  LinearProgress,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import React from 'react';
import { getLabel, getTypeLabel } from '../../../helpers/featureLabel';
import { t } from '../../../services/intl';
import { useFeatureContext } from '../../utils/FeatureContext';
import { useEditDialogContext } from '../helpers/EditDialogContext';

// Kept out of the lazily loaded EditDialogBody chunk: it is shown right after
// the click, while that chunk and the fresh OSM data are still loading.

const MAX_TAGS = 14;

const Body = styled.div`
  max-width: 900px;
  padding: 24px;
`;

const TagRow = styled.div`
  display: flex;
  gap: 12px;
  padding: 6px 0;
  border-bottom: 1px solid ${({ theme }) => theme.palette.divider};
  font-size: 13px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  opacity: 0.6;

  > span:first-of-type {
    flex: 0 0 40%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  > span:last-of-type {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

/** What is already known about the feature, until the editor is ready. */
export const EditDialogLoadingBody = () => {
  const { feature } = useFeatureContext();
  const tags = Object.entries(feature?.tags ?? {});
  const label = feature ? getLabel(feature) : '';
  const typeLabel = feature ? getTypeLabel(feature) : '';

  return (
    <>
      <LinearProgress aria-label={t('loading')} />
      <Body>
        <Typography variant="h5" component="p" sx={{ mb: 0.5 }}>
          {label}
        </Typography>
        {typeLabel && typeLabel !== label && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {typeLabel}
          </Typography>
        )}
        <Skeleton variant="rounded" height={56} sx={{ mb: 2 }} />
        <Skeleton variant="rounded" height={56} sx={{ mb: 3 }} />
        {tags.slice(0, MAX_TAGS).map(([key, value]) => (
          <TagRow key={key}>
            <span>{key}</span>
            <span>{value}</span>
          </TagRow>
        ))}
      </Body>
    </>
  );
};

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: ${({ theme }) => theme.zIndex.modal};
  overflow: auto;
  background-color: ${({ theme }) => theme.palette.background.paper};
  color: ${({ theme }) => theme.palette.text.primary};
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  font-size: 1.25rem;
  font-weight: 500;
`;

/** Stand-in for the whole dialog while its code chunk is being downloaded. */
export const EditDialogLoadingOverlay = () => {
  const { close } = useEditDialogContext();

  return (
    <Overlay role="dialog" aria-busy="true">
      <Header>
        <Stack direction="row" sx={{ gap: 2, alignItems: 'center' }}>
          <EditIcon />
          {t('editdialog.edit_heading')}
        </Stack>
        <IconButton color="secondary" edge="end" onClick={close}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Header>
      <EditDialogLoadingBody />
    </Overlay>
  );
};
