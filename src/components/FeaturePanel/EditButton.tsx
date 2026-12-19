import { Box, Button } from '@mui/material';
import styled from '@emotion/styled';
import EditIcon from '@mui/icons-material/Edit';
import AddLocationIcon from '@mui/icons-material/AddLocation';
import React from 'react';
import { t } from '../../services/intl';
import { getUrlOsmId } from '../../services/helpers';
import { Feature } from '../../services/types';
import { isModifiedClick } from '../helpers';
import { useEditDialogContext } from './helpers/EditDialogContext';
import { useEditDialogFeature } from './EditDialog/utils';
import { QuickActionButton } from './QuickActions/QuickActionButton';

const ResponsiveButton = styled(Button)`
  @container (max-width: 220px) {
    min-width: 0;
    padding: 8px;
    & .MuiButton-startIcon {
      margin: 0;
    }
  }
`;

const ButtonText = styled.span`
  @container (max-width: 220px) {
    display: none;
  }
`;

const getLabel = (isAddPlace: boolean, isUndelete: boolean) => {
  if (isAddPlace) return t('featurepanel.add_place_button');
  if (isUndelete) return t('featurepanel.undelete_button');
  return t('featurepanel.edit_button');
};

// A click before hydration would do nothing – as a link to the edit URL it
// opens the editor by a page load instead (EditDialogProvider reads `/edit`).
const getEditHref = (feature: Feature) =>
  feature.point || feature.osmMeta.id < 0
    ? undefined
    : `/${getUrlOsmId(feature.osmMeta)}/edit`;

export const EditQuickAction = () => {
  const { feature, isAddPlace, isUndelete } = useEditDialogFeature();
  const { open } = useEditDialogContext();

  if (feature.skeleton) return null;

  return (
    <QuickActionButton
      icon={isAddPlace || isUndelete ? AddLocationIcon : EditIcon}
      label={getLabel(isAddPlace, isUndelete)}
      href={getEditHref(feature)}
      onClick={(e) => {
        if (isModifiedClick(e)) return;
        e.preventDefault();
        open();
      }}
    />
  );
};

export const EditButton = () => {
  const { isAddPlace, isUndelete } = useEditDialogFeature();
  const { open } = useEditDialogContext();

  return (
    <Box
      sx={{
        mt: 3,
        mb: 3,
        mx: 'auto',
        textAlign: 'center',
      }}
    >
      <ResponsiveButton
        size="large"
        startIcon={
          isAddPlace || isUndelete ? <AddLocationIcon /> : <EditIcon />
        }
        variant="outlined"
        color="primary"
        onClick={open}
      >
        <ButtonText>{getLabel(isAddPlace, isUndelete)}</ButtonText>
      </ResponsiveButton>
    </Box>
  );
};
