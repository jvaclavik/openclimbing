import styled from '@emotion/styled';
import {
  Box,
  Button,
  Chip,
  Link as MuiLink,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import { getCountryFlag, getCountryName } from '../../services/getCountryFlag';
import { intl, t, tPlural } from '../../services/intl';
import { profilePathForOsmDisplayName } from '../../services/my-ticks/profilePaths';
import { getEditorName } from '../../services/recent-changes/classifyChange';
import { hasErrors } from '../../services/recent-changes/validateTags';
import type { RecentChange } from '../../services/recent-changes/types';
import { tint } from '../utils/panelUi';
import { ChangesetMenu, MoreButton, useContextMenu } from './ChangeMenus';
import { ChangePhotos } from './ChangePhotos';
import { ChangeRow } from './ChangeRow';
import { useFocusedChange } from './FocusedChange';
import type { ChangesetGroup } from './groupChanges';
import {
  ACTION_COLORS,
  ERROR_COLOR,
  formatRelativeTime,
  getFeaturePath,
  getUserComment,
} from './helpers';
import { UserAvatar } from './UserAvatar';

const Card = styled.article<{ $error: boolean }>`
  position: relative;
  padding: 10px 12px 8px;
  border-radius: 14px;
  background: ${({ theme }) => tint(theme, 0.035)};
  border: 1px solid
    ${({ theme, $error }) =>
      $error ? 'rgba(239, 108, 0, 0.45)' : tint(theme, 0.06)};
`;

const UserLink = styled(Link)`
  color: inherit;
  text-decoration: none;
  font-weight: 700;
  font-size: 14.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover,
  &:focus-visible {
    text-decoration: underline;
  }
`;

const Count = styled.span<{ $color: string }>`
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: ${({ $color }) => $color};
`;

const INITIAL_ROWS = 4;
const MORE_STEP = 50;
const BULK_THRESHOLD = 100;

const Location = ({ changes }: { changes: RecentChange[] }) => {
  const withParents = changes.find((change) => change.parents?.length);
  const countryCode = changes.find((change) => change.countryCode)?.countryCode;
  if (!withParents && !countryCode) return null;
  const parents = withParents?.parents ?? [];

  return (
    <Typography
      variant="caption"
      noWrap
      component="div"
      sx={{ color: 'text.secondary', mt: 0.25 }}
    >
      {countryCode && (
        <span title={getCountryName(countryCode, intl.lang)}>
          {getCountryFlag(countryCode)}{' '}
        </span>
      )}
      {parents.map((parent, index) => (
        <React.Fragment key={parent.osmId}>
          {index > 0 && ' · '}
          <MuiLink
            component={Link}
            href={getFeaturePath(parent)}
            color="inherit"
            underline="hover"
          >
            {parent.name}
          </MuiLink>
        </React.Fragment>
      ))}
    </Typography>
  );
};

type Props = {
  group: ChangesetGroup;
  onUserClick: (user: string) => void;
};

const Counts = ({ changes }: { changes: RecentChange[] }) => {
  const count = (action: RecentChange['action']) =>
    changes.filter((change) => change.action === action).length;
  const errorCount = changes.filter((change) =>
    hasErrors(change.problems),
  ).length;

  return (
    <Stack
      direction="row"
      spacing={1.25}
      sx={{ mt: 1, mb: 0.25, alignItems: 'center' }}
    >
      <Typography
        variant="caption"
        sx={{ color: 'text.secondary', fontWeight: 600 }}
      >
        {tPlural('recent_changes.changes_count', changes.length)}
      </Typography>
      {(['create', 'modify', 'delete'] as const).map((action) => {
        const value = count(action);
        if (!value) return null;
        const sign = { create: '+', modify: '~', delete: '−' }[action];
        return (
          <Tooltip key={action} title={t(`recent_changes.action.${action}`)}>
            <Count $color={ACTION_COLORS[action]}>
              {sign}
              {value}
            </Count>
          </Tooltip>
        );
      })}
      {errorCount > 0 && (
        <Count $color={ERROR_COLOR}>
          ⚠ {tPlural('recent_changes.problems_count', errorCount)}
        </Count>
      )}
    </Stack>
  );
};

export const ChangesetCard = ({ group, onUserClick }: Props) => {
  const [visibleRows, setVisibleRows] = useState(INITIAL_ROWS);
  const { menuProps, openFromButton, onContextMenu } = useContextMenu();
  const { changes } = group;
  const { focus } = useFocusedChange();

  useEffect(() => {
    if (!focus) return;
    const index = changes.findIndex(({ key }) => key === focus.key);
    if (index >= 0) setVisibleRows((rows) => Math.max(rows, index + 1));
  }, [focus, changes]);
  const notes = [
    ...new Set(
      group.comments
        .map((comment) => getUserComment(comment, group.isOpenClimbing))
        .filter(Boolean),
    ),
  ];
  const isBulk = changes.length >= BULK_THRESHOLD;
  const hiddenRows = changes.length - visibleRows;
  const profileUrl = profilePathForOsmDisplayName(group.user);
  const hasErrorRows = changes.some((change) => hasErrors(change.problems));

  return (
    <Card $error={hasErrorRows} onContextMenu={onContextMenu}>
      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
        <Link
          href={profileUrl}
          aria-label={group.user}
          style={{ borderRadius: '50%', display: 'flex' }}
        >
          <UserAvatar user={group.user} />
        </Link>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack
            direction="row"
            spacing={0.75}
            sx={{ alignItems: 'center', minWidth: 0 }}
          >
            <UserLink href={profileUrl}>{group.user}</UserLink>
            {!group.isOpenClimbing && (
              <Chip
                size="small"
                variant="outlined"
                label={getEditorName(group.createdBy)}
                title={group.createdBy}
                sx={{
                  height: 18,
                  fontSize: 10.5,
                  fontWeight: 600,
                  color: 'text.secondary',
                  flexShrink: 0,
                }}
              />
            )}
            {isBulk && (
              <Chip
                size="small"
                label={t('recent_changes.bulk')}
                color="warning"
                variant="outlined"
                sx={{ height: 18, fontSize: 10.5, flexShrink: 0 }}
              />
            )}
          </Stack>
          <Location changes={changes} />
        </Box>

        <Typography
          variant="caption"
          title={[group.oldestTimestamp, group.timestamp]
            .filter((time, i, all) => all.indexOf(time) === i)
            .map((time) => new Date(time).toLocaleString(intl.lang))
            .join(' – ')}
          sx={{
            color: 'text.secondary',
            flexShrink: 0,
            alignSelf: 'flex-start',
            mt: 0.25,
          }}
        >
          {formatRelativeTime(group.timestamp)}
        </Typography>
        <Box sx={{ alignSelf: 'flex-start', mt: -0.5, mr: -0.75 }}>
          <MoreButton onClick={openFromButton} />
        </Box>
      </Stack>

      {notes.length > 0 && (
        <Typography
          variant="caption"
          component="p"
          sx={{
            mt: 0.75,
            mb: 0,
            color: 'text.secondary',
            fontStyle: 'italic',
            overflowWrap: 'anywhere',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          „{notes.join(' · ')}“
        </Typography>
      )}

      <ChangePhotos changes={changes} />

      <Counts changes={changes} />

      <Box sx={{ mx: -0.5 }}>
        {changes.slice(0, visibleRows).map((change) => (
          <ChangeRow key={change.key} change={change} />
        ))}
      </Box>

      {hiddenRows > 0 && (
        <Button
          size="small"
          onClick={() => setVisibleRows((rows) => rows + MORE_STEP)}
          sx={{ ml: -0.75 }}
        >
          {t('recent_changes.show_all', {
            count: Math.min(changes.length, visibleRows + MORE_STEP),
          })}
        </Button>
      )}
      {hiddenRows <= 0 && changes.length > INITIAL_ROWS && (
        <Button
          size="small"
          onClick={() => setVisibleRows(INITIAL_ROWS)}
          sx={{ ml: -0.75 }}
        >
          {t('recent_changes.show_less')}
        </Button>
      )}

      <ChangesetMenu
        group={group}
        menuProps={menuProps}
        onFilterUser={onUserClick}
      />
    </Card>
  );
};
