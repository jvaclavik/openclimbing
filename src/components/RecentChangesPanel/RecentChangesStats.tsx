import styled from '@emotion/styled';
import {
  alpha,
  Box,
  Button,
  ListSubheader,
  Menu,
  MenuItem,
  Skeleton,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import React, { useState } from 'react';
import { getCountryFlag, getCountryName } from '../../services/getCountryFlag';
import { intl, t, tPlural } from '../../services/intl';
import type { TranslationId } from '../../services/types';
import { OPENCLIMBING_EDITOR } from '../../services/recent-changes/classifyChange';
import {
  DEFAULT_RECENT_CHANGES_FILTERS,
  RANKING_SORTS,
  RankingEntry,
  RankingSort,
  PeriodStats,
  RecentChangesFilters,
  RecentChangesStatsResponse,
  STATS_PERIODS,
  StatsBucket,
  StatsPeriod,
} from '../../services/recent-changes/types';
import { CONTENT_GAP } from '../utils/PanelHelpers';
import { formatCount, tint } from '../utils/panelUi';
import { UserAvatar } from './UserAvatar';

const KpiGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 6px;
`;

const Kpi = styled.div<{ $active?: boolean }>`
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  padding: 8px 10px;
  border-radius: 12px;
  background: ${({ theme, $active }) =>
    $active ? alpha(theme.palette.primary.main, 0.14) : tint(theme, 0.04)};
  border: 1px solid
    ${({ theme, $active }) =>
      $active ? theme.palette.primary.main : 'transparent'};
  transition:
    background 0.15s ease,
    border-color 0.15s ease;
`;

const KpiButton = styled(Kpi)`
  appearance: none;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    background: ${({ theme, $active }) =>
      $active ? alpha(theme.palette.primary.main, 0.2) : tint(theme, 0.08)};
  }
`.withComponent('button');

const KpiValue = styled.div`
  font-family: ${({ theme }) => theme.typography.h1.fontFamily};
  font-size: 22px;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) => theme.palette.primary.main};
`;

const KpiLabel = styled.div`
  margin-top: 2px;
  color: ${({ theme }) => theme.palette.text.secondary};
  font-size: 11px;
  line-height: 1.2;
`;

const CHART_TOOLTIP_PROPS = {
  slotProps: { transition: { timeout: 0 } },
  enterDelay: 0,
  enterNextDelay: 0,
} as const;

const SubHeading = styled.div`
  margin: 14px 0 6px;
  color: ${({ theme }) => theme.palette.text.secondary};
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
`;

type KpiDef = {
  label: TranslationId;
  get: (stats: PeriodStats) => number;
  format?: (value: number) => string;
  tooltip?: TranslationId;
  filter?: Partial<RecentChangesFilters>;
};

const getOpenClimbingShare = (stats: PeriodStats) =>
  stats.allEdits
    ? Math.round((stats.openclimbingEdits / stats.allEdits) * 100)
    : 0;

const NO_CONTENT_FILTERS: Partial<RecentChangesFilters> = {
  kinds: DEFAULT_RECENT_CHANGES_FILTERS.kinds,
  actions: DEFAULT_RECENT_CHANGES_FILTERS.actions,
  topo: DEFAULT_RECENT_CHANGES_FILTERS.topo,
  withPhoto: DEFAULT_RECENT_CHANGES_FILTERS.withPhoto,
  onlyProblems: DEFAULT_RECENT_CHANGES_FILTERS.onlyProblems,
};

const KPIS: KpiDef[] = [
  {
    label: 'recent_changes.stat_edits',
    get: (s) => s.edits,
    filter: NO_CONTENT_FILTERS,
  },
  { label: 'recent_changes.stat_mappers', get: (s) => s.mappers },
  {
    label: 'recent_changes.stat_new_routes',
    get: (s) => s.newRoutes,
    filter: { kinds: ['route'], actions: ['create'] },
  },
  {
    label: 'recent_changes.stat_topos',
    get: (s) => s.topos,
    filter: { topo: 'with' },
  },
  {
    label: 'recent_changes.stat_openclimbing_share',
    get: getOpenClimbingShare,
    format: (value) => `${value} %`,
    tooltip: 'recent_changes.openclimbing_share_tooltip',
    filter: { editors: [OPENCLIMBING_EDITOR] },
  },
  {
    label: 'recent_changes.stat_photos',
    get: (s) => s.photos,
    filter: { withPhoto: true },
  },
  {
    label: 'recent_changes.stat_new_crags',
    get: (s) => s.newCrags,
    filter: { kinds: ['crag', 'area', 'boulder'], actions: ['create'] },
  },
  {
    label: 'recent_changes.stat_problems',
    get: (s) => s.withProblems,
    filter: { onlyProblems: true },
  },
];

const sameValue = (a: unknown, b: unknown) =>
  Array.isArray(a) && Array.isArray(b)
    ? [...a].sort().join() === [...b].sort().join()
    : a === b;

const isFilterActive = (
  filter: Partial<RecentChangesFilters>,
  filters: RecentChangesFilters,
) =>
  Object.entries(filter).every(([key, value]) =>
    sameValue(filters[key as keyof RecentChangesFilters], value),
  );

const getFilterPatch = (
  filter: Partial<RecentChangesFilters>,
  filters: RecentChangesFilters,
): Partial<RecentChangesFilters> =>
  isFilterActive(filter, filters) && filter !== NO_CONTENT_FILTERS
    ? Object.fromEntries(
        Object.keys(filter).map((key) => [
          key,
          key === 'editors'
            ? []
            : DEFAULT_RECENT_CHANGES_FILTERS[key as keyof RecentChangesFilters],
        ]),
      )
    : filter;

const CHART_HEIGHT = 64;

const Bars = styled.div`
  display: flex;
  height: ${CHART_HEIGHT}px;
`;

const BarSlot = styled.div`
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  align-items: flex-end;
  padding: 0 1px;
  border-radius: 3px 3px 0 0;
  cursor: default;

  &:hover {
    background: ${({ theme }) => tint(theme, 0.06)};
  }
  &:hover > div {
    filter: brightness(1.15);
  }
`;

const Bar = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column-reverse;
  border-radius: 3px 3px 0 0;
  overflow: hidden;
`;

const LegendDot = styled.span<{ $color: string }>`
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 5px;
  border-radius: 2px;
  background: ${({ $color }) => $color};
`;

const formatBucket = (bucket: StatsBucket, period: StatsPeriod) =>
  new Date(bucket.start).toLocaleString(
    intl.lang || 'en',
    period === '24h'
      ? { hour: 'numeric', minute: '2-digit' }
      : { weekday: 'short', day: 'numeric', month: 'numeric' },
  );

const ActivityChart = ({
  buckets,
  period,
}: {
  buckets: StatsBucket[];
  period: StatsPeriod;
}) => {
  const theme = useTheme();
  const max = Math.max(1, ...buckets.map((bucket) => bucket.total));
  const ocColor = theme.palette.primary.main;
  const otherColor = tint(theme, 0.18);

  return (
    <Box>
      <Bars>
        {buckets.map((bucket) => {
          const other = bucket.total - bucket.openclimbing;
          return (
            <Tooltip
              {...CHART_TOOLTIP_PROPS}
              key={bucket.start}
              placement="top"
              title={
                <>
                  <b>{formatBucket(bucket, period)}</b>
                  <br />
                  <LegendDot $color={ocColor} />
                  {t('recent_changes.chart_openclimbing')}:{' '}
                  {bucket.openclimbing}
                  <br />
                  <LegendDot $color="#bbb" />
                  {t('recent_changes.chart_other')}: {other}
                </>
              }
            >
              <BarSlot>
                <Bar
                  style={{
                    height: `${Math.max(2, (bucket.total / max) * 100)}%`,
                  }}
                >
                  <div
                    style={{ flex: bucket.openclimbing, background: ocColor }}
                  />
                  <div
                    style={{
                      flex: bucket.total ? other : 1,
                      background: otherColor,
                    }}
                  />
                </Bar>
              </BarSlot>
            </Tooltip>
          );
        })}
      </Bars>
      <Stack
        direction="row"
        spacing={2}
        sx={{
          mt: 0.75,
          fontSize: 11,
          color: 'text.secondary',
          alignItems: 'center',
        }}
      >
        <span>
          <LegendDot $color={ocColor} />
          {t('recent_changes.chart_openclimbing')}
        </span>
        <span>
          <LegendDot $color={otherColor} />
          {t('recent_changes.chart_other')}
        </span>
        <Box sx={{ flex: 1 }} />
        <span>max {formatCount(max)}</span>
      </Stack>
    </Box>
  );
};

const RANKING_HEIGHT = 56;

const COLUMN_WIDTH = 30;
const COLUMN_GAP = 3;

const RankingGrid = styled.div`
  margin-right: calc(-1 * ${CONTENT_GAP});
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: ${COLUMN_WIDTH}px;
  gap: ${COLUMN_GAP}px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: thin;
  padding-bottom: 4px;
`;

const RankingColumn = styled('button', {
  shouldForwardProp: (prop) => !prop.startsWith('$'),
})<{ $active?: boolean }>`
  all: unset;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding: 2px 0 4px;
  border-radius: 8px;
  cursor: ${({ onClick }) => (onClick ? 'pointer' : 'default')};
  background: ${({ theme, $active }) =>
    $active ? alpha(theme.palette.primary.main, 0.16) : 'transparent'};
  outline: 1px solid
    ${({ theme, $active }) =>
      $active ? theme.palette.primary.main : 'transparent'};
  outline-offset: -1px;

  &:hover,
  &:focus-visible {
    background: ${({ theme }) => tint(theme, 0.06)};
  }
  &:hover .ranking-bar,
  &:focus-visible .ranking-bar {
    filter: brightness(1.15);
  }
`;

const RankingBarArea = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: center;
  width: 100%;
  height: ${RANKING_HEIGHT}px;
`;

const RankingBar = styled.div`
  width: 75%;
  border-radius: 4px 4px 0 0;
  background: ${({ theme }) => theme.palette.primary.main};
`;

const Flag = styled.span`
  font-size: 18px;
  line-height: 24px;
`;

type RankingItem = {
  key: string;
  count: number;
  icon: React.ReactNode;
  tooltip: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
};

const RankingChart = ({ items }: { items: RankingItem[] }) => {
  const max = Math.max(1, ...items.map((item) => item.count));
  return (
    <RankingGrid>
      {items.map((item, index) => (
        <Tooltip
          {...CHART_TOOLTIP_PROPS}
          key={item.key}
          title={item.tooltip}
          placement="top"
          arrow
        >
          <RankingColumn
            type="button"
            onClick={item.onClick}
            aria-label={item.key}
            aria-pressed={item.active}
            $active={item.active}
          >
            <RankingBarArea>
              <RankingBar
                className="ranking-bar"
                style={{
                  height: `${Math.max(4, (item.count / max) * 100)}%`,
                  opacity: 1 - (index / items.length) * 0.6,
                }}
              />
            </RankingBarArea>
            {item.icon}
          </RankingColumn>
        </Tooltip>
      ))}
    </RankingGrid>
  );
};

const CountTooltip = ({
  title,
  entry,
  hint,
}: {
  title: React.ReactNode;
  entry: RankingEntry;
  hint?: string;
}) => (
  <>
    <b>{title}</b>
    <br />
    {tPlural('recent_changes.changes_count', entry.count)}
    {entry.topoRoutes > 0 && (
      <>
        <br />
        {tPlural('recent_changes.topo_routes_count', entry.topoRoutes)}
      </>
    )}
    {entry.newRoutes > 0 && (
      <>
        <br />
        {tPlural('recent_changes.new_routes_count', entry.newRoutes)}
      </>
    )}
    {hint && (
      <Box component="div" sx={{ opacity: 0.75, mt: 0.25 }}>
        {hint}
      </Box>
    )}
  </>
);

const getRankingValue = (entry: RankingEntry, sort: RankingSort) =>
  sort === 'edits' ? entry.count : (entry[sort] ?? 0);

const SortMenu = ({
  sort,
  onChange,
}: {
  sort: RankingSort;
  onChange: (sort: RankingSort) => void;
}) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <Button
        size="small"
        color="inherit"
        aria-label={t('recent_changes.ranking_sort')}
        aria-haspopup="menu"
        onClick={(e) => setAnchor(e.currentTarget)}
        endIcon={<ArrowDropDownIcon />}
        sx={{
          mr: -1,
          py: 0,
          textTransform: 'none',
          fontSize: 12,
          color: 'text.secondary',
          '& .MuiButton-endIcon': { ml: 0 },
        }}
      >
        {t(`recent_changes.ranking_sort.${sort}`)}
      </Button>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <ListSubheader sx={{ lineHeight: '32px' }}>
          {t('recent_changes.ranking_sort')}
        </ListSubheader>
        {RANKING_SORTS.map((option) => (
          <MenuItem
            key={option}
            selected={option === sort}
            onClick={() => {
              onChange(option);
              setAnchor(null);
            }}
          >
            {t(`recent_changes.ranking_sort.${option}`)}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};

const SortableRanking = ({
  title,
  entries,
  sort,
  onSortChange,
  toItem,
}: {
  title: string;
  entries: RankingEntry[];
  sort: RankingSort;
  onSortChange: (sort: RankingSort) => void;
  toItem: (
    entry: RankingEntry,
    isFirst: boolean,
  ) => Omit<RankingItem, 'count' | 'key'>;
}) => {
  const sorted = entries
    .filter((entry) => getRankingValue(entry, sort) > 0)
    .sort(
      (a, b) =>
        getRankingValue(b, sort) - getRankingValue(a, sort) ||
        b.count - a.count,
    );
  return (
    <Box>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', justifyContent: 'space-between' }}
      >
        <SubHeading>{title}</SubHeading>
        <SortMenu sort={sort} onChange={onSortChange} />
      </Stack>
      {sorted.length ? (
        <RankingChart
          items={sorted.map((entry, index) => ({
            key: entry.name,
            count: getRankingValue(entry, sort),
            ...toItem(entry, index === 0),
          }))}
        />
      ) : (
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {t('recent_changes.ranking_sort_empty')}
        </Typography>
      )}
    </Box>
  );
};

const EDITOR_COLORS = ['#6d4c41', '#2e7d32', '#ef6c00', '#8e24aa', '#00838f'];

const EditorsBar = ({ stats }: { stats: PeriodStats }) => {
  const theme = useTheme();
  const total = stats.edits || 1;
  const colorOf = (name: string, index: number) =>
    name === 'OpenClimbing'
      ? theme.palette.primary.main
      : EDITOR_COLORS[index % EDITOR_COLORS.length];

  return (
    <Box>
      <Box
        sx={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden' }}
      >
        {stats.editors.map((editor, index) => (
          <Tooltip
            {...CHART_TOOLTIP_PROPS}
            key={editor.name}
            title={`${editor.name}: ${editor.count}`}
          >
            <Box
              sx={{ flex: editor.count, bgcolor: colorOf(editor.name, index) }}
            />
          </Tooltip>
        ))}
      </Box>
      <Stack
        direction="row"
        sx={{ flexWrap: 'wrap', columnGap: 1.5, mt: 0.75, fontSize: 11.5 }}
      >
        {stats.editors.map((editor, index) => (
          <Box
            key={editor.name}
            component="span"
            sx={{ color: 'text.secondary' }}
          >
            <LegendDot $color={colorOf(editor.name, index)} />
            {editor.name} {Math.round((editor.count / total) * 100)} %
          </Box>
        ))}
      </Stack>
    </Box>
  );
};

type Props = {
  data: RecentChangesStatsResponse | undefined;
  period: StatsPeriod;
  filters: RecentChangesFilters;
  onFilter: (patch: Partial<RecentChangesFilters>) => void;
  onPeriodChange: (period: StatsPeriod) => void;
  onUserClick: (user: string) => void;
  mapperSort: RankingSort;
  onMapperSortChange: (sort: RankingSort) => void;
  countrySort: RankingSort;
  onCountrySortChange: (sort: RankingSort) => void;
};

export const RecentChangesStats = ({
  data,
  period,
  filters,
  onFilter,
  onPeriodChange,
  onUserClick,
  mapperSort,
  onMapperSortChange,
  countrySort,
  onCountrySortChange,
}: Props) => {
  const { editors } = filters;
  const stats = data?.periods[period];
  const coveredSince = data?.coveredSince ? new Date(data.coveredSince) : null;
  const periodMs =
    { '24h': 1, '7d': 7, '30d': 30, '60d': 60 }[period] * 24 * 3600 * 1000;
  const partial =
    coveredSince &&
    Date.now() - coveredSince.getTime() < periodMs - 3600 * 1000;

  return (
    <Box>
      <ToggleButtonGroup
        exclusive
        size="small"
        fullWidth
        value={period}
        onChange={(_, value) => value && onPeriodChange(value)}
        sx={{ mb: 1.25 }}
      >
        {STATS_PERIODS.map((value) => (
          <ToggleButton
            key={value}
            value={value}
            sx={{ py: 0.25, fontWeight: 700 }}
          >
            {t(`recent_changes.period.${value}` as TranslationId)}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <KpiGrid>
        {KPIS.map((kpi) => {
          const value = stats ? kpi.get(stats) : 0;
          const content = (
            <>
              <KpiValue>
                {stats ? (
                  (kpi.format ?? formatCount)(value)
                ) : (
                  <Skeleton width="60%" />
                )}
              </KpiValue>
              <KpiLabel>{t(kpi.label)}</KpiLabel>
            </>
          );
          const tooltip = kpi.tooltip ? t(kpi.tooltip, { percent: value }) : '';
          if (!kpi.filter) {
            return (
              <Tooltip key={kpi.label} title={tooltip}>
                <Kpi>{content}</Kpi>
              </Tooltip>
            );
          }
          const active = isFilterActive(kpi.filter, filters);
          return (
            <Tooltip key={kpi.label} title={tooltip}>
              <KpiButton
                type="button"
                $active={active && kpi.filter !== NO_CONTENT_FILTERS}
                aria-pressed={active}
                onClick={() => onFilter(getFilterPatch(kpi.filter, filters))}
              >
                {content}
              </KpiButton>
            </Tooltip>
          );
        })}
      </KpiGrid>

      {stats ? (
        <>
          <Box sx={{ mt: 1.5 }}>
            <ActivityChart buckets={stats.buckets} period={period} />
          </Box>

          <Box>
            {stats.topMappers.length > 0 && (
              <SortableRanking
                title={t('recent_changes.top_mappers')}
                entries={stats.topMappers}
                sort={mapperSort}
                onSortChange={onMapperSortChange}
                toItem={(mapper, isFirst) => ({
                  icon: <UserAvatar user={mapper.name} size={22} />,
                  tooltip: (
                    <CountTooltip
                      title={`${isFirst ? '🏆 ' : ''}${mapper.name}`}
                      entry={mapper}
                      hint={t('recent_changes.filter_by_user', {
                        user: mapper.name,
                      })}
                    />
                  ),
                  active: filters.user === mapper.name,
                  onClick: () =>
                    filters.user === mapper.name
                      ? onFilter({ user: '' })
                      : onUserClick(mapper.name),
                })}
              />
            )}
            {stats.topCountries.length > 0 && (
              <SortableRanking
                title={t('recent_changes.top_countries')}
                entries={stats.topCountries}
                sort={countrySort}
                onSortChange={onCountrySortChange}
                toItem={(country) => ({
                  icon: <Flag>{getCountryFlag(country.name)}</Flag>,
                  tooltip: (
                    <CountTooltip
                      title={getCountryName(country.name, intl.lang)}
                      entry={country}
                      hint={t('recent_changes.filter_by_country')}
                    />
                  ),
                  active: filters.country === country.name,
                  onClick: () =>
                    onFilter({
                      country:
                        filters.country === country.name ? '' : country.name,
                    }),
                })}
              />
            )}
          </Box>

          <Box>
            {stats.editors.length > 1 && editors.length !== 1 && (
              <Box>
                <SubHeading>{t('recent_changes.editors')}</SubHeading>
                <EditorsBar stats={stats} />
              </Box>
            )}
          </Box>

          {partial && coveredSince && (
            <Typography
              variant="caption"
              component="div"
              sx={{ mt: 1, color: 'text.secondary' }}
            >
              {t('recent_changes.covered_since', {
                date: coveredSince.toLocaleString(intl.lang),
              })}
            </Typography>
          )}
        </>
      ) : (
        <Skeleton variant="rounded" height={CHART_HEIGHT} sx={{ mt: 1.5 }} />
      )}
    </Box>
  );
};
