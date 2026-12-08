import styled from '@emotion/styled';
import { Box, Skeleton, Stack, Typography } from '@mui/material';
import React from 'react';
import { useQuery } from 'react-query';
import { fetchJson } from '../../services/fetch';
import { t } from '../../services/intl';
import type {
  ChangeDiffResponse,
  RecentChange,
} from '../../services/recent-changes/types';
import { tint } from '../utils/panelUi';
import { distanceMeters } from './helpers';
import { ProblemList } from './ProblemList';
import { useEditInOpenClimbing } from './ChangeMenus';

type DiffRow = {
  key: string;
  before?: string;
  after?: string;
};

const diffTags = (
  before: Record<string, string>,
  after: Record<string, string>,
): DiffRow[] =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((key) => before[key] !== after[key])
    .sort()
    .map((key) => ({ key, before: before[key], after: after[key] }));

const TagTable = styled.div`
  display: grid;
  grid-template-columns: minmax(90px, max-content) 1fr;
  column-gap: 10px;
  row-gap: 5px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  line-height: 1.45;
  padding: 8px 10px;
  border-radius: 8px;
  background: ${({ theme }) => tint(theme, 0.04)};
  overflow-x: auto;
`;

const Key = styled.span`
  color: ${({ theme }) => theme.palette.text.secondary};
  white-space: nowrap;
`;

const Value = styled.span`
  min-width: 0;
  word-break: break-word;
`;

const Removed = styled.div`
  color: ${({ theme }) =>
    theme.palette.mode === 'dark' ? '#ef9a9a' : '#c62828'};
  text-decoration: line-through;
  text-decoration-color: ${({ theme }) =>
    theme.palette.mode === 'dark'
      ? 'rgba(239, 154, 154, 0.6)'
      : 'rgba(198, 40, 40, 0.5)'};
  word-break: break-word;
`;

const Added = styled.div`
  color: ${({ theme }) =>
    theme.palette.mode === 'dark' ? '#81c784' : '#2e7d32'};
  word-break: break-word;
`;

const AllTags = ({ tags }: { tags: Record<string, string> }) => (
  <TagTable>
    {Object.keys(tags)
      .sort()
      .map((key) => (
        <React.Fragment key={key}>
          <Key>{key}</Key>
          <Value>{tags[key]}</Value>
        </React.Fragment>
      ))}
  </TagTable>
);

const TagDiff = ({ change }: { change: RecentChange }) => {
  const enabled = change.action === 'modify' && change.version > 1;
  const { data, isLoading, isError } = useQuery(
    ['recent-changes-diff', change.osmType, change.osmId, change.version],
    () =>
      fetchJson<ChangeDiffResponse>(
        `/api/recent-changes/diff?type=${change.osmType}&id=${change.osmId}&version=${change.version}`,
      ),
    { enabled, staleTime: Infinity },
  );

  if (change.action === 'delete') {
    return (
      <>
        <Typography variant="caption" color="text.secondary">
          {t('recent_changes.diff_deleted')}
        </Typography>
        <AllTags tags={change.tags} />
      </>
    );
  }

  if (!enabled) {
    return (
      <>
        <Typography variant="caption" color="text.secondary">
          {t('recent_changes.diff_new')}
        </Typography>
        <AllTags tags={change.tags} />
      </>
    );
  }

  if (isLoading) {
    return <Skeleton variant="rounded" height={60} />;
  }

  if (isError || !data?.found || !data.tags) {
    return (
      <>
        <Typography variant="caption" color="text.secondary">
          {t('recent_changes.diff_error')}
        </Typography>
        <AllTags tags={change.tags} />
      </>
    );
  }

  const rows = diffTags(data.tags, change.tags);
  const moved =
    change.lon !== undefined &&
    data.lon !== undefined &&
    change.osmType === 'node'
      ? distanceMeters([data.lon, data.lat], [change.lon, change.lat])
      : 0;

  return (
    <Stack spacing={0.5}>
      {moved >= 0.5 && (
        <Typography variant="caption" color="text.secondary">
          📍 {t('recent_changes.diff_moved', { meters: moved.toFixed(1) })}
        </Typography>
      )}
      {rows.length ? (
        <TagTable>
          {rows.map(({ key, before, after }) => (
            <React.Fragment key={key}>
              <Key>{key}</Key>
              <Value>
                {before !== undefined && <Removed>{before}</Removed>}
                {after !== undefined && <Added>{after}</Added>}
              </Value>
            </React.Fragment>
          ))}
        </TagTable>
      ) : (
        moved < 0.5 && (
          <Typography variant="caption" color="text.secondary">
            {t('recent_changes.diff_no_tag_changes')}
          </Typography>
        )
      )}
    </Stack>
  );
};

type Props = {
  change: RecentChange;
  menuButton?: React.ReactNode;
};

export const ChangeDetail = ({ change, menuButton }: Props) => {
  const editInOpenClimbing = useEditInOpenClimbing();
  const isDeleted = change.action === 'delete';
  return (
    <Stack direction="row" spacing={0.5} sx={{ pt: 1, pb: 1.5 }}>
      <Stack spacing={1.25} sx={{ flex: 1, minWidth: 0 }}>
        {change.problems.length > 0 && (
          <ProblemList
            problems={change.problems}
            onEdit={
              isDeleted ? undefined : (tag) => editInOpenClimbing(change, tag)
            }
          />
        )}
        <TagDiff change={change} />
      </Stack>
      {menuButton && <Box sx={{ mt: -0.5 }}>{menuButton}</Box>}
    </Stack>
  );
};
