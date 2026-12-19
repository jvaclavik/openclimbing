import AddLocationAltOutlinedIcon from '@mui/icons-material/AddLocationAltOutlined';
import { Button, ListItemIcon, MenuItem } from '@mui/material';
import React from 'react';
import { t } from '../../../../../services/intl';
import { FeatureTags, TranslationId } from '../../../../../services/types';
import { PoiIcon } from '../../../../utils/icons/PoiIcon';
import { useMoreMenu } from '../../../Climbing/useMoreMenu';

export type RelatedPlacePreset = {
  key: string;
  label: TranslationId;
  tags: FeatureTags;
  role: string;
};

// Things a visitor of a climbing area/crag needs besides the rock. Anything
// else can still be linked with "Add from URL" or by drag & drop.
export const RELATED_PLACE_PRESETS: RelatedPlacePreset[] = [
  {
    key: 'parking',
    label: 'editdialog.related_place.parking',
    tags: { amenity: 'parking' },
    role: 'parking',
  },
  {
    key: 'bus_stop',
    label: 'editdialog.related_place.bus_stop',
    tags: { highway: 'bus_stop', public_transport: 'platform' },
    role: '',
  },
  {
    key: 'toilets',
    label: 'editdialog.related_place.toilets',
    tags: { amenity: 'toilets' },
    role: '',
  },
  {
    key: 'drinking_water',
    label: 'editdialog.related_place.drinking_water',
    tags: { amenity: 'drinking_water' },
    role: '',
  },
  {
    key: 'information',
    label: 'editdialog.related_place.information',
    tags: { tourism: 'information', information: 'board' },
    role: '',
  },
  {
    key: 'shelter',
    label: 'editdialog.related_place.shelter',
    tags: { amenity: 'shelter' },
    role: '',
  },
  {
    key: 'camp_site',
    label: 'editdialog.related_place.camp_site',
    tags: { tourism: 'camp_site' },
    role: '',
  },
];

type Props = {
  onAdd: (preset: RelatedPlacePreset) => void;
};

export const AddRelatedPlaceButton = ({ onAdd }: Props) => {
  const { MoreMenu, handleClickMore, handleCloseMore } = useMoreMenu();

  return (
    <>
      <Button
        startIcon={<AddLocationAltOutlinedIcon />}
        onClick={handleClickMore}
        variant="text"
        color="secondary"
      >
        {t('editdialog.related_place.add')}
      </Button>
      <MoreMenu>
        {RELATED_PLACE_PRESETS.map((preset) => (
          <MenuItem
            key={preset.key}
            onClick={(e) => {
              handleCloseMore(e);
              onAdd(preset);
            }}
          >
            <ListItemIcon>
              <PoiIcon tags={preset.tags} size={16} middle themed />
            </ListItemIcon>
            {t(preset.label)}
          </MenuItem>
        ))}
      </MoreMenu>
    </>
  );
};
