import { CircularProgress, IconButton, Tooltip } from '@mui/material';
import LayersClearOutlinedIcon from '@mui/icons-material/LayersClearOutlined';
import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import React, { useState } from 'react';
import { t } from '../../services/intl';
import type { RecentChange } from '../../services/recent-changes/types';
import { ChangeMapPopup } from './ChangeMapPopup';
import { useHideOtherMapFeatures } from './useHideOtherMapFeatures';
import {
  fitMapToChanges,
  useRecentChangesMapLayer,
} from './useRecentChangesMapLayer';

const toolbarButtonSx = {
  border: 1,
  borderColor: 'divider',
  borderRadius: '10px',
};

type Selected = { key: string; lngLat: [number, number] };

export const RecentChangesMap = ({
  changes,
  hideOtherFeatures,
}: {
  changes: RecentChange[];
  hideOtherFeatures: boolean;
}) => {
  const [selected, setSelected] = useState<Selected | null>(null);
  useRecentChangesMapLayer(changes, (key, lngLat) =>
    setSelected({ key, lngLat }),
  );
  useHideOtherMapFeatures(hideOtherFeatures);

  const change = selected && changes.find(({ key }) => key === selected.key);
  if (!change) return null;
  return (
    <ChangeMapPopup
      change={change}
      lngLat={selected.lngLat}
      onClose={() => setSelected(null)}
    />
  );
};

export const MapActions = ({
  changes,
  loading,
  hideOtherFeatures,
  onToggleHide,
}: {
  changes: RecentChange[];
  loading: boolean;
  hideOtherFeatures: boolean;
  onToggleHide: () => void;
}) => {
  const hideLabel = hideOtherFeatures
    ? t('recent_changes.show_other_map_features')
    : t('recent_changes.hide_other_map_features');

  return (
    <>
      {loading && <CircularProgress size={14} />}
      <Tooltip title={hideLabel}>
        <IconButton
          aria-label={hideLabel}
          aria-pressed={hideOtherFeatures}
          color={hideOtherFeatures ? 'primary' : 'default'}
          onClick={onToggleHide}
          sx={{
            ...toolbarButtonSx,
            borderColor: hideOtherFeatures ? 'primary.main' : 'divider',
          }}
        >
          <LayersClearOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      {changes.length > 0 && (
        <Tooltip title={t('recent_changes.fit_map')}>
          <IconButton
            aria-label={t('recent_changes.fit_map')}
            onClick={() => fitMapToChanges(changes)}
            sx={toolbarButtonSx}
          >
            <MapOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </>
  );
};
