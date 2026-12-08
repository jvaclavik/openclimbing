import type { RecentChange } from '../../services/recent-changes/types';
import { getDayKey } from './helpers';

export type ChangesetGroup = {
  key: string;
  user: string;
  createdBy: string;
  isOpenClimbing: boolean;
  timestamp: string;
  oldestTimestamp: string;
  changesets: number[];
  comments: string[];
  changes: RecentChange[];
};

export type DayGroup = {
  dayKey: string;
  timestamp: string;
  changesets: ChangesetGroup[];
};

const SESSION_GAP_MS = 60 * 60 * 1000;

const canJoin = (group: ChangesetGroup, change: RecentChange) =>
  group.user === change.user &&
  group.createdBy === change.createdBy &&
  new Date(group.oldestTimestamp).getTime() -
    new Date(change.timestamp).getTime() <
    SESSION_GAP_MS;

const addChange = (group: ChangesetGroup, change: RecentChange) => {
  group.changes.push(change);
  group.oldestTimestamp = change.timestamp;
  if (!group.changesets.includes(change.changeset)) {
    group.changesets.push(change.changeset);
  }
  if (change.comment && !group.comments.includes(change.comment)) {
    group.comments.push(change.comment);
  }
};

export const groupChanges = (changes: RecentChange[]): DayGroup[] => {
  const days: DayGroup[] = [];
  // the session each changeset went into, so that a changeset interleaved
  // with someone else's edits still lands in one card
  const groupByChangeset = new Map<string, ChangesetGroup>();

  changes.forEach((change) => {
    const dayKey = getDayKey(change.timestamp);
    let day = days[days.length - 1];
    if (!day || day.dayKey !== dayKey) {
      day = { dayKey, timestamp: change.timestamp, changesets: [] };
      days.push(day);
    }

    const changesetKey = `${dayKey}-${change.changeset}`;
    const known = groupByChangeset.get(changesetKey);
    if (known) {
      addChange(known, change);
      return;
    }

    const last = day.changesets[day.changesets.length - 1];
    if (last && canJoin(last, change)) {
      addChange(last, change);
      groupByChangeset.set(changesetKey, last);
      return;
    }

    const group: ChangesetGroup = {
      key: changesetKey,
      user: change.user,
      createdBy: change.createdBy,
      isOpenClimbing: change.isOpenClimbing,
      timestamp: change.timestamp,
      oldestTimestamp: change.timestamp,
      changesets: [],
      comments: [],
      changes: [],
    };
    addChange(group, change);
    groupByChangeset.set(changesetKey, group);
    day.changesets.push(group);
  });

  return days;
};
