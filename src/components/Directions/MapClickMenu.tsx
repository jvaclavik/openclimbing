import { useEffect, useRef, useState } from 'react';
import { ListItemIcon, ListItemText, Menu, MenuItem } from '@mui/material';
import AddLocationAltIcon from '@mui/icons-material/AddLocationAlt';
import SportsScoreIcon from '@mui/icons-material/SportsScore';
import TripOriginIcon from '@mui/icons-material/TripOrigin';
import { t } from '../../services/intl';
import { getGlobalMap } from '../../services/mapStorage';
import { getDirectionsCoordsOption } from '../SearchBox/options/coords';
import { getOptionToLonLat } from '../SearchBox/getOptionToLonLat';
import { Option } from '../SearchBox/types';
import { MapClickOverride, useMapStateContext } from '../utils/MapStateContext';
import { useDirectionsContext } from './DirectionsContext';
import { usePointsActions } from './useGetOnSubmit';

const getScreenPosition = (option: Option) => {
  const map = getGlobalMap();
  const { x, y } = map.project(getOptionToLonLat(option));
  const { left, top } = map.getContainer().getBoundingClientRect();
  return { left: left + x, top: top + y };
};

/**
 * A click fills the focused or the first empty input. When all are filled, it
 * asks what to do, so a misclick never overwrites a finished route.
 */
export const MapClickMenu = () => {
  const { points, focusedIndexRef, navigating } = useDirectionsContext();
  const { setPoint, addVia } = usePointsActions();
  const { mapClickOverrideRef } = useMapStateContext();
  const [clicked, setClicked] = useState<Option | null>(null);

  const onClickRef = useRef<MapClickOverride>();
  onClickRef.current = (coords, label) => {
    if (navigating) return;
    const option = getDirectionsCoordsOption(coords, label);
    const emptyIndex = points.indexOf(null);
    const index = focusedIndexRef.current ?? emptyIndex;
    focusedIndexRef.current = null;
    if (index >= 0 && index < points.length) {
      setPoint(index, option);
    } else {
      setClicked(option);
    }
  };

  useEffect(() => {
    mapClickOverrideRef.current = (coords, label) =>
      onClickRef.current(coords, label);
    return () => {
      mapClickOverrideRef.current = undefined;
    };
  }, [mapClickOverrideRef]);

  if (!clicked) return null;

  const choose = (action: () => void) => () => {
    setClicked(null);
    action();
  };

  return (
    <Menu
      open
      onClose={() => setClicked(null)}
      anchorReference="anchorPosition"
      anchorPosition={getScreenPosition(clicked)}
    >
      <MenuItem onClick={choose(() => setPoint(0, clicked))}>
        <ListItemIcon>
          <TripOriginIcon fontSize="small" />
        </ListItemIcon>
        <ListItemText>{t('directions.map_menu.from_here')}</ListItemText>
      </MenuItem>
      <MenuItem onClick={choose(() => addVia(clicked))}>
        <ListItemIcon>
          <AddLocationAltIcon fontSize="small" />
        </ListItemIcon>
        <ListItemText>{t('directions.map_menu.add_stop')}</ListItemText>
      </MenuItem>
      <MenuItem onClick={choose(() => setPoint(points.length - 1, clicked))}>
        <ListItemIcon>
          <SportsScoreIcon fontSize="small" />
        </ListItemIcon>
        <ListItemText>{t('directions.map_menu.to_here')}</ListItemText>
      </MenuItem>
    </Menu>
  );
};
