import {
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Tooltip,
  Typography,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import FilterListAltIcon from '@mui/icons-material/FilterListAlt';
import HistoryIcon from '@mui/icons-material/History';
import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlineOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import Link from 'next/link';
import Router from 'next/router';
import React, { useState } from 'react';
import { t } from '../../services/intl';
import type { RecentChange } from '../../services/recent-changes/types';
import { useEditDialogContext } from '../FeaturePanel/helpers/EditDialogContext';
import type { ChangesetGroup } from './groupChanges';
import {
  cleanComment,
  getChangesetUrl,
  getFeaturePath,
  getIdEditorUrl,
  getOsmHistoryUrl,
  getOsmUserHistoryUrl,
  getOsmUserUrl,
} from './helpers';
import { fitMapToChanges } from './useRecentChangesMapLayer';

// the global `a:hover, a:focus` underline – and the menu focuses its first item
const LINK_ITEM_SX = {
  color: 'inherit',
  '&, &:hover, &:focus': { textDecoration: 'none' },
};

export const useEditInOpenClimbing = () => {
  const { open, openWithTag } = useEditDialogContext();
  return async (change: RecentChange, focusTag?: string) => {
    const navigated = await Router.push(getFeaturePath(change));
    if (!navigated) return;
    if (focusTag) openWithTag(focusTag);
    else open();
  };
};

type MenuPosition =
  | { anchorEl: HTMLElement; position?: undefined }
  | { anchorEl?: undefined; position: { top: number; left: number } };

export const useContextMenu = () => {
  const [state, setState] = useState<MenuPosition | null>(null);
  return {
    menuProps: {
      open: !!state,
      onClose: () => setState(null),
      onClick: () => setState(null),
      anchorEl: state?.anchorEl,
      anchorReference: state?.position
        ? ('anchorPosition' as const)
        : ('anchorEl' as const),
      anchorPosition: state?.position,
    },
    openFromButton: (e: React.MouseEvent<HTMLElement>) => {
      e.stopPropagation();
      setState({ anchorEl: e.currentTarget });
    },
    onContextMenu: (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest('a')) return;
      if (!e.currentTarget.contains(e.target as Node)) return; // from a portal
      e.preventDefault();
      e.stopPropagation();
      setState({ position: { top: e.clientY, left: e.clientX } });
    },
  };
};

type MenuProps = ReturnType<typeof useContextMenu>['menuProps'];

export const MoreButton = ({
  onClick,
  className,
}: {
  onClick: (e: React.MouseEvent<HTMLElement>) => void;
  className?: string;
}) => (
  <Tooltip title={t('recent_changes.more_actions')}>
    <IconButton
      size="small"
      className={className}
      aria-label={t('recent_changes.more_actions')}
      onClick={onClick}
      sx={{ color: 'text.secondary' }}
    >
      <MoreVertIcon fontSize="small" />
    </IconButton>
  </Tooltip>
);

const ExternalItem = ({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) => (
  <MenuItem
    component="a"
    href={href}
    target="_blank"
    rel="noopener"
    sx={LINK_ITEM_SX}
  >
    <ListItemIcon>{icon}</ListItemIcon>
    <ListItemText>{children}</ListItemText>
  </MenuItem>
);

export const ChangeMenu = ({
  change,
  menuProps,
}: {
  change: RecentChange;
  menuProps: MenuProps;
}) => {
  const isDeleted = change.action === 'delete';
  const hasLocation = change.lon !== undefined && change.lat !== undefined;
  const editInOpenClimbing = useEditInOpenClimbing();

  return (
    <Menu {...menuProps}>
      {!isDeleted && (
        <MenuItem
          component={Link}
          href={getFeaturePath(change)}
          sx={LINK_ITEM_SX}
        >
          <ListItemIcon>
            <VisibilityOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('recent_changes.show_detail')}</ListItemText>
        </MenuItem>
      )}
      {!isDeleted && (
        <MenuItem onClick={() => editInOpenClimbing(change)}>
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>
            {t('recent_changes.edit_in_openclimbing')}
          </ListItemText>
        </MenuItem>
      )}
      {hasLocation && (
        <MenuItem onClick={() => fitMapToChanges([change])}>
          <ListItemIcon>
            <MapOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('recent_changes.fit_map')}</ListItemText>
        </MenuItem>
      )}
      {!isDeleted && <Divider />}
      {!isDeleted && (
        <ExternalItem
          href={getIdEditorUrl(change)}
          icon={<OpenInNewIcon fontSize="small" />}
        >
          {t('recent_changes.open_in_id')}
        </ExternalItem>
      )}
      <ExternalItem
        href={getOsmHistoryUrl(change)}
        icon={<HistoryIcon fontSize="small" />}
      >
        {t('recent_changes.osm_history')}
      </ExternalItem>
    </Menu>
  );
};

export const ChangesetMenu = ({
  group,
  menuProps,
  onFilterUser,
}: {
  group: ChangesetGroup;
  menuProps: MenuProps;
  onFilterUser: (user: string) => void;
}) => {
  const [newestChangeset] = group.changesets;
  const comments = [
    ...new Set(group.comments.map(cleanComment).filter(Boolean)),
  ];

  return (
    <Menu {...menuProps} slotProps={{ paper: { sx: { maxWidth: 340 } } }}>
      <MenuItem onClick={() => fitMapToChanges(group.changes)}>
        <ListItemIcon>
          <MapOutlinedIcon fontSize="small" />
        </ListItemIcon>
        <ListItemText>{t('recent_changes.fit_map')}</ListItemText>
      </MenuItem>
      <MenuItem onClick={() => onFilterUser(group.user)}>
        <ListItemIcon>
          <FilterListAltIcon fontSize="small" />
        </ListItemIcon>
        <ListItemText>
          {t('recent_changes.filter_by_user', { user: group.user })}
        </ListItemText>
      </MenuItem>
      <Divider />
      <ExternalItem
        href={getChangesetUrl(newestChangeset)}
        icon={<ReceiptLongOutlinedIcon fontSize="small" />}
      >
        {t('recent_changes.changeset_on_osm')} #{newestChangeset}
      </ExternalItem>
      {group.changesets.length > 1 && (
        <ExternalItem
          href={getOsmUserHistoryUrl(group.user)}
          icon={<HistoryIcon fontSize="small" />}
        >
          {t('recent_changes.user_changesets', {
            count: `${group.changesets.length}`,
          })}
        </ExternalItem>
      )}
      <ExternalItem
        href={getOsmUserUrl(group.user)}
        icon={<PersonOutlineIcon fontSize="small" />}
      >
        {t('recent_changes.user_osm_profile')}
      </ExternalItem>
      {comments.length > 0 && <Divider />}
      {comments.length > 0 && (
        <Typography
          component="div"
          variant="caption"
          sx={{
            display: 'block',
            px: 2,
            py: 0.5,
            color: 'text.secondary',
            whiteSpace: 'normal',
            overflowWrap: 'anywhere',
          }}
        >
          {comments.slice(0, 5).map((comment) => (
            <div key={comment}>{comment}</div>
          ))}
          {comments.length > 5 && `+${comments.length - 5}`}
        </Typography>
      )}
    </Menu>
  );
};
