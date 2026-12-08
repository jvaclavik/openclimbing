import styled from '@emotion/styled';
import {
  alpha,
  Autocomplete,
  Badge,
  Box,
  Button,
  Chip,
  FormControlLabel,
  IconButton,
  Stack,
  Switch,
  TextField,
  Tooltip,
} from '@mui/material';
import FilterListAltIcon from '@mui/icons-material/FilterListAlt';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import React, { useState } from 'react';
import { intl, t } from '../../services/intl';
import { getCountryFlag, getCountryName } from '../../services/getCountryFlag';
import type { TranslationId } from '../../services/types';
import { countActiveFilters } from '../../services/recent-changes/filters';
import { OPENCLIMBING_EDITOR } from '../../services/recent-changes/classifyChange';
import {
  CHANGE_ACTIONS,
  CHANGE_KINDS,
  ChangeAction,
  ChangeKind,
  CountEntry,
} from '../../services/recent-changes/types';
import {
  FilterBody,
  FilterCard,
  FilterSectionLabel,
  filterChipSx,
} from '../FeaturePanel/Climbing/Filter/filterUi';
import { PoiIcon } from '../utils/icons/PoiIcon';
import { useOsmAuthContext } from '../utils/OsmAuthContext';
import { GLASS_PAPER_SX, PopperWithArrow } from '../utils/PopperWithArrow';
import { tint } from '../utils/panelUi';
import { ACTION_COLORS } from './helpers';
import type { RecentChangesSettings } from './useRecentChanges';

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];

const TypeGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 6px;
`;

const TypeTile = styled.button<{ $selected: boolean }>`
  appearance: none;
  font: inherit;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px 4px 8px;
  border-radius: 10px;
  cursor: pointer;
  color: inherit;
  background: ${({ theme, $selected }) =>
    $selected ? alpha(theme.palette.primary.main, 0.16) : tint(theme, 0.03)};
  border: 1px solid
    ${({ theme, $selected }) =>
      $selected ? theme.palette.primary.main : tint(theme, 0.12)};
  transition:
    background 0.15s ease,
    border-color 0.15s ease;

  &:hover {
    background: ${({ theme, $selected }) =>
      $selected ? alpha(theme.palette.primary.main, 0.22) : tint(theme, 0.07)};
  }
`;

const TypeCaption = styled.span`
  font-size: 0.68rem;
  font-weight: 700;
  line-height: 1.2;
  text-align: center;
`;

const Dot = styled.span<{ $color: string }>`
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-left: 8px !important;
  border-radius: 50%;
  background: ${({ $color }) => $color};
`;

const KIND_ICON_TAGS: Record<ChangeKind, Record<string, string>> = {
  route: { climbing: 'route_bottom', sport: 'climbing' },
  boulder: { climbing: 'boulder', sport: 'climbing' },
  crag: { climbing: 'crag', sport: 'climbing' },
  area: { climbing: 'area', sport: 'climbing' },
  gym: { leisure: 'sports_centre', sport: 'climbing' },
  other: { natural: 'peak' },
};

const autocompleteSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '10px',
    bgcolor: (theme) => tint(theme, 0.03),
  },
  '& .MuiOutlinedInput-notchedOutline': {
    borderColor: (theme) => tint(theme, 0.18),
  },
};

const switchLabelProps = {
  typography: { sx: { fontWeight: 600, fontSize: '0.85rem' } },
};

const SwitchRow = ({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) => (
  <FormControlLabel
    sx={{ m: 0, width: '100%', justifyContent: 'space-between' }}
    labelPlacement="start"
    control={
      <Switch
        size="small"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    }
    label={label}
    slotProps={switchLabelProps}
  />
);

const FilterChip = ({
  selected,
  ...props
}: React.ComponentProps<typeof Chip> & { selected: boolean }) => (
  <Chip
    size="small"
    color={selected ? 'primary' : 'default'}
    variant={selected ? 'filled' : 'outlined'}
    {...props}
    sx={(theme) => filterChipSx(theme, !selected)}
  />
);

type Props = {
  settings: RecentChangesSettings;
  update: (patch: Partial<RecentChangesSettings>) => void;
  resetFilters: () => void;
  mappers: CountEntry[];
  editorOptions: CountEntry[];
};

type BarProps = Props & {
  actions?: React.ReactNode;
};

const UserFilter = ({
  settings,
  update,
  mappers,
}: Pick<Props, 'settings' | 'update' | 'mappers'>) => {
  const { loggedIn, osmUser } = useOsmAuthContext();
  const isMine = loggedIn && settings.user === osmUser;

  return (
    <FilterCard>
      <FilterSectionLabel>{t('recent_changes.filter_user')}</FilterSectionLabel>
      <Autocomplete
        freeSolo
        fullWidth
        size="small"
        options={mappers.map((mapper) => mapper.name)}
        value={settings.user || null}
        onChange={(_, value) => update({ user: value ?? '' })}
        onInputChange={(_, value, reason) => {
          if (reason === 'clear') update({ user: '' });
        }}
        renderOption={(props, option) => {
          const count = mappers.find((mapper) => mapper.name === option)?.count;
          return (
            <li {...props} key={option}>
              <Box sx={{ flex: 1 }}>{option}</Box>
              <Box
                component="span"
                sx={{ color: 'text.secondary', fontSize: 12 }}
              >
                {count}
              </Box>
            </li>
          );
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            placeholder={t('recent_changes.filter_user_placeholder')}
            sx={autocompleteSx}
            onBlur={(e) => {
              const value = e.target.value.trim();
              if (value !== settings.user) update({ user: value });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                update({ user: (e.target as HTMLInputElement).value.trim() });
              }
            }}
          />
        )}
      />
      {loggedIn && (
        <Stack direction="row" sx={{ mt: 1, mb: 0.25 }}>
          <FilterChip
            selected={isMine}
            label={t('recent_changes.filter_my_changes')}
            onClick={() => update({ user: isMine ? '' : osmUser })}
          />
        </Stack>
      )}
    </FilterCard>
  );
};

const MAX_EDITOR_OPTIONS = 8;

const EditorFilter = ({
  settings,
  update,
  options,
}: Pick<Props, 'settings' | 'update'> & { options: CountEntry[] }) => {
  const names = [
    ...new Set([
      OPENCLIMBING_EDITOR,
      ...options.slice(0, MAX_EDITOR_OPTIONS).map((option) => option.name),
      ...settings.editors,
    ]),
  ];
  const getCount = (name: string) =>
    options.find((option) => option.name === name)?.count;

  return (
    <FilterCard>
      <FilterSectionLabel>
        {t('recent_changes.filter_editor')}
      </FilterSectionLabel>
      <Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap', pb: 0.5 }}>
        <FilterChip
          selected={!settings.editors.length}
          label={t('recent_changes.filter_editor_all')}
          onClick={() => update({ editors: [] })}
        />
        {names.map((name) => (
          <FilterChip
            key={name}
            selected={settings.editors.includes(name)}
            label={name}
            title={getCount(name) ? `${getCount(name)}×` : undefined}
            onClick={() => update({ editors: toggle(settings.editors, name) })}
          />
        ))}
      </Stack>
    </FilterCard>
  );
};

const FilterPopover = ({
  settings,
  update,
  resetFilters,
  mappers,
  editorOptions,
  anchorEl,
  open,
  onClose,
  isDefault,
}: Props & {
  anchorEl: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  isDefault: boolean;
}) => (
  <PopperWithArrow
    title={t('recent_changes.filters')}
    isOpen={open}
    anchorEl={anchorEl}
    placement="bottom-end"
    offset={[0, 8]}
    sx={{ minWidth: 320, maxWidth: 360 }}
    paperSx={GLASS_PAPER_SX}
    onClickAway={(event) => {
      // the autocomplete list is rendered in a portal
      const target = event.target as HTMLElement;
      if (anchorEl?.contains(target)) return;
      if (target.closest?.('.MuiAutocomplete-popper')) return;
      onClose();
    }}
    addition={
      <Stack direction="row" sx={{ gap: 0.5, alignItems: 'center', mr: 1 }}>
        <Tooltip title={t('recent_changes.reset_filters')}>
          <span>
            <IconButton
              size="small"
              onClick={resetFilters}
              disabled={isDefault}
              aria-label={t('recent_changes.reset_filters')}
            >
              <RestartAltIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        <Button
          variant="contained"
          size="small"
          onClick={onClose}
          sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
        >
          {t('crag_filter.done')}
        </Button>
      </Stack>
    }
  >
    <FilterBody>
      <EditorFilter
        settings={settings}
        update={update}
        options={editorOptions}
      />

      <FilterCard>
        <FilterSectionLabel>
          {t('recent_changes.filter_kind')}
        </FilterSectionLabel>
        <TypeGrid>
          {CHANGE_KINDS.map((kind: ChangeKind) => {
            const selected = settings.kinds.includes(kind);
            const label = t(`recent_changes.kind.${kind}` as TranslationId);
            return (
              <TypeTile
                key={kind}
                type="button"
                $selected={selected}
                aria-pressed={selected}
                onClick={() => update({ kinds: toggle(settings.kinds, kind) })}
              >
                <Box sx={{ display: 'flex', height: 22, mr: '-6px' }}>
                  {kind === 'route' ? (
                    <ShowChartIcon
                      sx={{ fontSize: 22, mr: '6px', color: 'text.secondary' }}
                    />
                  ) : (
                    <PoiIcon
                      tags={KIND_ICON_TAGS[kind]}
                      size={20}
                      middle
                      themed
                    />
                  )}
                </Box>
                <TypeCaption>{label}</TypeCaption>
              </TypeTile>
            );
          })}
        </TypeGrid>
      </FilterCard>

      <UserFilter settings={settings} update={update} mappers={mappers} />

      <FilterCard>
        <Stack sx={{ gap: 1.5, pb: 0.5 }}>
          <Box>
            <FilterSectionLabel>
              {t('recent_changes.filter_action')}
            </FilterSectionLabel>
            <Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap' }}>
              {CHANGE_ACTIONS.map((action: ChangeAction) => (
                <FilterChip
                  key={action}
                  selected={settings.actions.includes(action)}
                  icon={<Dot $color={ACTION_COLORS[action]} />}
                  label={t(`recent_changes.action.${action}` as TranslationId)}
                  onClick={() =>
                    update({ actions: toggle(settings.actions, action) })
                  }
                />
              ))}
            </Stack>
          </Box>
          <Box>
            <FilterSectionLabel>
              {t('recent_changes.filter_topo')}
            </FilterSectionLabel>
            <Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap' }}>
              {(['with', 'without'] as const).map((value) => (
                <FilterChip
                  key={value}
                  selected={settings.topo === value}
                  label={t(`recent_changes.filter_topo_${value}`)}
                  onClick={() =>
                    update({ topo: settings.topo === value ? 'any' : value })
                  }
                />
              ))}
            </Stack>
          </Box>
        </Stack>
      </FilterCard>

      <FilterCard>
        <SwitchRow
          checked={settings.withPhoto}
          onChange={(withPhoto) => update({ withPhoto })}
          label={t('recent_changes.filter_photo')}
        />
        <SwitchRow
          checked={settings.onlyProblems}
          onChange={(onlyProblems) => update({ onlyProblems })}
          label={t('recent_changes.filter_problems')}
        />
        <SwitchRow
          checked={settings.viewport}
          onChange={(viewport) => update({ viewport })}
          label={t('recent_changes.filter_viewport')}
        />
      </FilterCard>
    </FilterBody>
  </PopperWithArrow>
);

const ActiveFilters = ({
  settings,
  update,
}: Pick<Props, 'settings' | 'update'>) => {
  const chips: { key: string; label: string; onDelete: () => void }[] = [
    ...settings.editors.map((editor) => ({
      key: `editor-${editor}`,
      label: editor,
      onDelete: () => update({ editors: toggle(settings.editors, editor) }),
    })),
    ...(settings.country
      ? [
          {
            key: 'country',
            label: `${getCountryFlag(settings.country)} ${getCountryName(
              settings.country,
              intl.lang,
            )}`,
            onDelete: () => update({ country: '' }),
          },
        ]
      : []),
    ...(settings.user
      ? [
          {
            key: 'user',
            label: settings.user,
            onDelete: () => update({ user: '' }),
          },
        ]
      : []),
    ...settings.kinds.map((kind) => ({
      key: `kind-${kind}`,
      label: t(`recent_changes.kind.${kind}` as TranslationId),
      onDelete: () => update({ kinds: toggle(settings.kinds, kind) }),
    })),
    ...settings.actions.map((action) => ({
      key: `action-${action}`,
      label: t(`recent_changes.action.${action}` as TranslationId),
      onDelete: () => update({ actions: toggle(settings.actions, action) }),
    })),
    ...(settings.topo !== 'any'
      ? [
          {
            key: 'topo',
            label: t(`recent_changes.filter_topo_${settings.topo}`),
            onDelete: () => update({ topo: 'any' }),
          },
        ]
      : []),
    ...(settings.withPhoto
      ? [
          {
            key: 'photo',
            label: t('recent_changes.filter_photo'),
            onDelete: () => update({ withPhoto: false }),
          },
        ]
      : []),
    ...(settings.onlyProblems
      ? [
          {
            key: 'problems',
            label: t('recent_changes.filter_problems'),
            onDelete: () => update({ onlyProblems: false }),
          },
        ]
      : []),
    ...(settings.viewport
      ? [
          {
            key: 'viewport',
            label: t('recent_changes.filter_viewport'),
            onDelete: () => update({ viewport: false }),
          },
        ]
      : []),
  ];

  if (!chips.length) return null;

  return (
    <Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap' }}>
      {chips.map(({ key, label, onDelete }) => (
        <Chip
          key={key}
          size="small"
          color="primary"
          variant="outlined"
          label={label}
          onDelete={onDelete}
          sx={{
            fontWeight: 600,
            borderRadius: '8px',
            flexDirection: 'row-reverse',
            '& .MuiChip-deleteIcon': { margin: '0 -6px 0 5px' },
          }}
        />
      ))}
    </Stack>
  );
};

export const RecentChangesFiltersBar = ({ actions, ...props }: BarProps) => {
  const { settings, update } = props;
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const activeCount =
    countActiveFilters(settings) + (settings.viewport ? 1 : 0);

  return (
    <Box>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <ActiveFilters settings={settings} update={update} />
        </Box>
        {actions}
        <Badge
          badgeContent={activeCount}
          color="error"
          invisible={activeCount === 0}
        >
          <Tooltip title={t('recent_changes.filters')}>
            <IconButton
              color={open ? 'primary' : 'default'}
              aria-label={t('recent_changes.filters')}
              onClick={(event) => {
                setAnchorEl(event.currentTarget);
                setOpen((value) => !value);
              }}
              sx={{ border: 1, borderColor: 'divider', borderRadius: '10px' }}
            >
              <FilterListAltIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Badge>
      </Stack>
      <FilterPopover
        {...props}
        anchorEl={anchorEl}
        open={open}
        onClose={() => setOpen(false)}
        isDefault={activeCount === 0}
      />
    </Box>
  );
};
