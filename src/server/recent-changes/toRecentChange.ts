import type { Statement } from 'better-sqlite3';
import { resolveCountryCode } from 'next-codegrid';
import { getDb } from '../db/db';
import {
  getChangeKind,
  getChangePhotos,
  hasTopoPath,
  isOpenClimbingChange,
} from '../../services/recent-changes/classifyChange';
import { validateTags } from '../../services/recent-changes/validateTags';
import type {
  ChangeParent,
  RecentChange,
} from '../../services/recent-changes/types';
import type { OsmType } from '../../services/types';
import { BetawatchChange, getBetawatchKey } from './betawatchApi';

type LocationRow = {
  lon: number;
  lat: number;
  parentId: number | null;
  countryCode: string | null;
};

type ParentRow = {
  osmId: number;
  name: string | null;
  nameRaw: string | null;
  parentId: number | null;
};

type Lookup = {
  location: Statement<[string, number], LocationRow>;
  parent: Statement<[number], ParentRow>;
};

let lookup: Lookup | null | undefined;

const getLookup = (): Lookup | null => {
  if (lookup !== undefined) return lookup;
  try {
    const db = getDb();
    lookup = {
      location: db.prepare(
        `SELECT lon, lat, "parentId", "countryCode" FROM climbing_features
         WHERE "osmType" = ? AND "osmId" = ? LIMIT 1`,
      ),
      parent: db.prepare(
        `SELECT "osmId", name, "nameRaw", "parentId" FROM climbing_features
         WHERE "osmType" = 'relation' AND "osmId" = ? LIMIT 1`,
      ),
    };
  } catch (e) {
    console.warn('recent-changes: climbing DB not available', e); // eslint-disable-line no-console
    lookup = null;
  }
  return lookup;
};

const MAX_PARENTS = 2;

const getParents = (
  db: Lookup,
  parentId: number | null,
  selfRelationId: number | null,
): ChangeParent[] => {
  const parents: ChangeParent[] = [];
  let nextId = parentId;
  while (nextId && parents.length < MAX_PARENTS) {
    const row = db.parent.get(nextId);
    if (!row) break;
    const name = row.name || row.nameRaw;
    if (name && row.osmId !== selfRelationId) {
      parents.push({ osmType: 'relation', osmId: row.osmId, name });
    }
    nextId = row.parentId === nextId ? null : row.parentId;
  }
  return parents;
};

const enrich = (change: RecentChange): RecentChange => {
  const db = getLookup();
  if (!db) return change;
  try {
    const row = db.location.get(change.osmType, change.osmId);
    if (!row) return change;
    const parents = getParents(
      db,
      row.parentId,
      change.osmType === 'relation' ? change.osmId : null,
    );
    return {
      ...change,
      lon: change.lon ?? row.lon,
      lat: change.lat ?? row.lat,
      ...(row.countryCode && { countryCode: row.countryCode }),
      ...(parents.length && { parents }),
    };
  } catch {
    return change;
  }
};

const cache = new Map<string, RecentChange>();
const MAX_CACHE = 50_000;

export const toRecentChange = (change: BetawatchChange): RecentChange => {
  const key = getBetawatchKey(change);
  const cached = cache.get(key);
  if (cached) return cached;

  const tags = change.tags ?? {};
  const osmType = change.type as OsmType;
  const isDelete = change.action === 'delete';
  const createdBy = change.created_by ?? '';
  const comment = change.comment ?? '';

  const result = enrich({
    key,
    action: change.action,
    osmType,
    osmId: change.id,
    version: change.version,
    timestamp: change.timestamp,
    user: change.user,
    uid: change.uid,
    changeset: change.changeset,
    createdBy,
    comment,
    name: change.name ?? tags.name,
    tags,
    kind: getChangeKind(tags),
    hasTopo: hasTopoPath(tags),
    photos: isDelete ? [] : getChangePhotos(tags),
    isOpenClimbing: isOpenClimbingChange(createdBy, comment),
    problems: isDelete ? [] : validateTags(tags, osmType),
    ...(change.lat !== undefined &&
      change.lon !== undefined && { lat: change.lat, lon: change.lon }),
  });

  if (cache.size >= MAX_CACHE) cache.clear();
  cache.set(key, result);
  return result;
};

export const fillCountryCodes = async (changes: RecentChange[]) => {
  for (const change of changes) {
    if (
      change.countryCode === undefined &&
      change.lon !== undefined &&
      change.lat !== undefined
    ) {
      try {
        // eslint-disable-next-line no-await-in-loop
        const code = await resolveCountryCode([change.lon, change.lat]);
        change.countryCode = code ?? '';
      } catch {
        change.countryCode = '';
      }
    }
  }
};
