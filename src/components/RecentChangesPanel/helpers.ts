import { OSM_WEBSITE } from '../../services/osm/consts';
import { intl, t } from '../../services/intl';
import type {
  ChangeAction,
  RecentChange,
} from '../../services/recent-changes/types';

export const RECENT_CHANGES_PATH = '/recent-changes';

export const ACTION_COLORS: Record<ChangeAction, string> = {
  create: '#2e7d32',
  modify: '#0277bd',
  delete: '#c62828',
};
export const ERROR_COLOR = '#ef6c00';

export const getFeaturePath = (
  change: Pick<RecentChange, 'osmType' | 'osmId'>,
) =>
  `/${change.osmType}/${change.osmId}?back=${encodeURIComponent(RECENT_CHANGES_PATH)}`;

export const getIdEditorUrl = (change: RecentChange) => {
  const zoom = change.kind === 'area' ? 16 : 19;
  const hash =
    change.lat !== undefined && change.lon !== undefined
      ? `#map=${zoom}/${change.lat.toFixed(6)}/${change.lon.toFixed(6)}`
      : '';
  return `${OSM_WEBSITE}/edit?editor=id&${change.osmType}=${change.osmId}${hash}`;
};

export const getOsmHistoryUrl = (change: RecentChange) =>
  `${OSM_WEBSITE}/${change.osmType}/${change.osmId}/history`;

export const getChangesetUrl = (changeset: number) =>
  `${OSM_WEBSITE}/changeset/${changeset}`;

export const getOsmUserHistoryUrl = (user: string) =>
  `${OSM_WEBSITE}/user/${encodeURIComponent(user)}/history`;

export const getOsmUserUrl = (user: string) =>
  `${OSM_WEBSITE}/user/${encodeURIComponent(user)}`;

export const cleanComment = (comment: string) =>
  comment
    .replace(/#[\w.-]+/g, '')
    .replace(/\s+•\s*$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

const OPENCLIMBING_GENERATED_NOTE = /^\d+ routes$/;
const OPENCLIMBING_GENERATED =
  /^(?:(.*?)\s*•\s*)?(?:Edited|Deleted|Undeleted|Added)\s.*$/;

export const getUserComment = (comment: string, isOpenClimbing: boolean) => {
  const cleaned = cleanComment(comment);
  if (!isOpenClimbing) return cleaned;
  const match = cleaned.match(OPENCLIMBING_GENERATED);
  const note = match ? (match[1] ?? '').trim() : cleaned;
  return OPENCLIMBING_GENERATED_NOTE.test(note) ? '' : note;
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export const formatRelativeTime = (iso: string, now = Date.now()) => {
  const diff = now - new Date(iso).getTime();
  if (diff >= 24 * HOUR) {
    return new Date(iso).toLocaleTimeString(intl.lang || 'en', {
      hour: 'numeric',
      minute: '2-digit',
    });
  }
  const rtf = new Intl.RelativeTimeFormat(intl.lang || 'en', {
    numeric: 'auto',
    style: 'short',
  });
  if (diff < HOUR) {
    return rtf.format(-Math.max(0, Math.round(diff / MINUTE)), 'minute');
  }
  return rtf.format(-Math.round(diff / HOUR), 'hour');
};

export const getDayKey = (iso: string) => {
  const date = new Date(iso);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
};

export const formatDayLabel = (iso: string, now = new Date()) => {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (getDayKey(iso) === getDayKey(now.toISOString())) {
    return t('recent_changes.today');
  }
  if (getDayKey(iso) === getDayKey(yesterday.toISOString())) {
    return t('recent_changes.yesterday');
  }
  return new Date(iso).toLocaleDateString(intl.lang || 'en', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
};

export const distanceMeters = (
  [lon1, lat1]: [number, number],
  [lon2, lat2]: [number, number],
) => {
  const R = 6371e3;
  const x =
    ((lon2 - lon1) *
      Math.PI *
      Math.cos(((lat1 + lat2) / 2) * (Math.PI / 180))) /
    180;
  const y = ((lat2 - lat1) * Math.PI) / 180;
  return Math.sqrt(x * x + y * y) * R;
};
