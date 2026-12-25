import React, { useCallback, useState } from 'react';
import { ListItemIcon, ListItemText, Menu, MenuItem } from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import { t } from '../../services/intl';
import { ScreenPosition } from './listenLongPress';
import { usePointsActions } from './useGetOnSubmit';

type Opened = { index: number; position: ScreenPosition };

/** Menu of a route point, opened by a long press. */
export const usePointMenu = () => {
  const { removePoint } = usePointsActions();
  const [opened, setOpened] = useState<Opened | null>(null);

  const openMenu = useCallback(
    (index: number, position: ScreenPosition) => setOpened({ index, position }),
    [],
  );
  const close = () => setOpened(null);

  const menu = opened && (
    <Menu
      open
      onClose={close}
      anchorReference="anchorPosition"
      anchorPosition={opened.position}
    >
      <MenuItem
        onClick={() => {
          close();
          removePoint(opened.index);
        }}
        sx={{ color: 'error.main' }}
      >
        <ListItemIcon sx={{ color: 'inherit' }}>
          <DeleteOutlineIcon fontSize="small" />
        </ListItemIcon>
        <ListItemText>{t('directions.remove_point')}</ListItemText>
      </MenuItem>
    </Menu>
  );

  return { openMenu, menu };
};
