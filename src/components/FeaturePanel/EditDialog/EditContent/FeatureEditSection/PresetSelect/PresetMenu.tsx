import React, { useState } from 'react';
import { Divider, ListSubheader, Menu, MenuItem } from '@mui/material';
import { t } from '../../../../../../services/intl';
import { isClimbingCragOrArea } from '../../../../../../utils';
import { PoiIcon } from '../../../../../utils/icons/PoiIcon';
import { useCurrentItem, useEditContext } from '../../../context/EditContext';
import {
  TranslatedPreset,
  useDisplayedOptions,
  useOptions,
} from './useOptions';
import { SearchRow } from './SearchRow';
import { switchPresetTags } from './switchPreset';

// A parking in a climbing area/crag is a member with the `parking` role.
const useSetParkingRole = () => {
  const { items } = useEditContext();
  const { shortId } = useCurrentItem();

  return (newPreset: TranslatedPreset) => {
    const role = newPreset.tags?.amenity === 'parking' ? 'parking' : undefined;
    items
      .filter(({ tags }) => isClimbingCragOrArea(tags))
      .filter(({ members }) => members?.some((m) => m.shortId === shortId))
      .forEach(({ setMembers }) =>
        setMembers((prev) =>
          prev.map((member) =>
            member.shortId !== shortId
              ? member
              : role
                ? { ...member, role }
                : member.role === 'parking'
                  ? { ...member, role: '' }
                  : member,
          ),
        ),
      );
  };
};

const useGetOnClick = () => {
  const { presetKey, setTagsEntries } = useCurrentItem();
  const setParkingRole = useSetParkingRole();

  return (newPreset: TranslatedPreset) => {
    setTagsEntries((prev) => switchPresetTags(prev, presetKey, newPreset));
    setParkingRole(newPreset);
  };
};

const getPaperSize = (selectRef: HTMLElement) => {
  if (!selectRef) {
    return undefined;
  }
  const BOTTOM_PADDING = 50;
  const rect = selectRef.getBoundingClientRect();
  const height = window.innerHeight - (rect.top + rect.height) - BOTTOM_PADDING;
  return {
    style: {
      width: rect.width,
      maxHeight: height,
    },
  };
};

type Props = {
  anchorEl: HTMLElement;
  onClose: () => void;
};

export const PresetMenu = ({ anchorEl, onClose }: Props) => {
  const [searchText, setSearchText] = useState('');
  const options = useOptions();
  const { options: displayedOptions, relatedPlaces } = useDisplayedOptions(
    searchText,
    options,
  );
  const handleClick = useGetOnClick();

  if (!options.length) {
    return null;
  }

  const renderOption = (option: TranslatedPreset) => (
    <MenuItem
      key={option.presetKey}
      component="li"
      onClick={() => {
        handleClick(option);
        onClose();
      }}
    >
      <PoiIcon tags={option.tags} size={16} middle themed />
      <span style={{ paddingLeft: 5 }} />
      {option.name}
    </MenuItem>
  );

  return (
    <Menu
      anchorEl={anchorEl}
      open={Boolean(anchorEl)}
      onClose={onClose}
      autoFocus={false}
      slotProps={{ paper: getPaperSize(anchorEl) }}
    >
      <SearchRow searchText={searchText} setSearchText={setSearchText} />
      {displayedOptions.map(renderOption)}
      {relatedPlaces.length > 0 && [
        <Divider key="related-divider" />,
        <ListSubheader key="related-heading" sx={{ lineHeight: '36px' }}>
          {t('featurepanel.related_places')}
        </ListSubheader>,
        ...relatedPlaces.map(renderOption),
      ]}
    </Menu>
  );
};
