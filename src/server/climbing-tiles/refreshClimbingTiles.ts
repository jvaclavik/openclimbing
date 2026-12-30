import { overpassToGeojsons } from './overpass/overpassToGeojsons';
import { fetchOverpass } from '../../services/overpass/fetchOverpass';
import { getDb } from '../db/db';
import { addStats, queryTileStats } from './utils';
import { readFileSync, existsSync } from 'fs';
import {
  buildLogFactory,
  centerGeometry,
  recordsFactory,
} from './refreshClimbingTilesHelpers';
import { cacheTile000 } from './getClimbingTile';
import { GeojsonFeature, OsmResponse } from './overpass/types';
import { FeatureTags } from '../../services/types';
import { ClimbingFeaturesRow } from '../db/types';
import { resolveCountryCode } from 'next-codegrid';

// Overpass is a fallback. On production we use:
// - https://github.com/zbycz/openclimbing-osmium-import
// - https://github.com/zbycz/openclimbing-minutely-replication
const fetchFromOverpass = async () => {
  if (existsSync('../overpass.json')) {
    console.log('fetchFromOverpass: Using cache in ../overpass.json'); //eslint-disable-line no-console
    return JSON.parse(readFileSync('../overpass.json', 'utf8'));
  }

  // takes about 42 secs, 25MB; in May25 = 25MB - 217k items->55k records
  // sync this with openclimbing-osmium-import/02_extract_climbing_osmium.sh
  //              + openclimbing-minutely-replication/src/utils/filter.ts
  const query = `[out:json][timeout:100];(nwr[~"^climbing"~"."];nwr["sport"="climbing"];nwr["sport"="via_ferrata"];nwr["highway"="via_ferrata"];nwr["route"="via_ferrata"];nwr["via_ferrata_scale"];);(._;>>;);out qt;`;
  const data = await fetchOverpass(query, { nocache: true });

  if (data.elements.length < 1000) {
    throw new Error(
      `Overpass returned too few elements. Data:${JSON.stringify(data).substring(0, 200)}`,
    );
  }

  // writeFileSync('../overpass.json', JSON.stringify(data));
  return data;
};

const isClimbingDisallowed = (tags: FeatureTags) =>
  tags.climbing === 'no' || tags.climbing === 'prohibited';

const ROUTE_VALUES = ['route', 'route_bottom', 'abseil_route'];

const isRoute = (tags: FeatureTags) => ROUTE_VALUES.includes(tags.climbing);

const isFerrata = (tags: FeatureTags) =>
  tags.highway === 'via_ferrata' ||
  tags.route === 'via_ferrata' ||
  tags.sport === 'via_ferrata' ||
  !!tags.via_ferrata_scale;

// same condition as the osmium tags-filter which builds ../overpass.json
const hasClimbingTags = (tags: FeatureTags) =>
  tags.sport === 'climbing' ||
  tags.leisure === 'climbing' ||
  isFerrata(tags) ||
  Object.keys(tags).some((key) => key.startsWith('climbing'));

const getClimbingRelationMemberIds = (relations: GeojsonFeature[]) => {
  const memberIds = new Set<string>();
  for (const relation of relations) {
    if (!relation.tags || isClimbingDisallowed(relation.tags)) continue;
    if (!hasClimbingTags(relation.tags)) continue;

    for (const member of relation.members ?? []) {
      memberIds.add(`${member.type}/${member.ref}`);
    }
  }
  return memberIds;
};

// The dataset contains also elements with no climbing tag at all - nodes forming
// the geometry of a matched way and members of matched relations. Rules which
// don't test a climbing tag (natural=peak, type=site) must not pick those up -
// eg. node/1499407286 natural=peak is only a geometry node of a highway=path
// tagged climbing:grade:uiaa. Gyms need a climbing tag of their own, as members
// can be restaurants, toilets etc.
const isClimbingRelatedFactory =
  (climbingRelationMemberIds: Set<string>) => (feature: GeojsonFeature) =>
    hasClimbingTags(feature.tags) ||
    climbingRelationMemberIds.has(
      `${feature.osmMeta.type}/${feature.osmMeta.id}`,
    );

// (splitting this function doesn't make sense - it has very simple structure)
// eslint-disable-next-line max-lines-per-function
export const getNewRecords = (
  data: OsmResponse,
  log: (message: string) => void,
) => {
  const geojsons = overpassToGeojsons(data, log); // 300 ms on 200k items
  const { records, addRecord, addRecordWithLine } = recordsFactory(log);
  const isClimbingRelated = isClimbingRelatedFactory(
    getClimbingRelationMemberIds(geojsons.relation),
  );

  for (const node of geojsons.node) {
    if (!node.tags || isClimbingDisallowed(node.tags)) continue;
    if (node.tags.climbing === 'area') {
      addRecord('area', node);
    }

    //
    else if (
      node.tags.climbing === 'crag' ||
      node.tags.climbing === 'boulder' ||
      (node.tags.natural === 'peak' && isClimbingRelated(node))
    ) {
      addRecord('crag', node);
    }

    //
    else if (isRoute(node.tags)) {
      addRecord('route', node);
    }

    //
    else if (node.tags.climbing === 'route_top') {
      addRecord('route_top', node);
    }

    //
    else if (node.tags.leisure && hasClimbingTags(node.tags)) {
      addRecord('gym', node);
    }

    // omit playground=climbingwall with sport=climbing
    else if (node.tags.playground) {
      continue;
    }

    // usually natural=cliff + sport=via_ferrata + via_ferrata=start
    else if (isFerrata(node.tags)) {
      addRecord('ferrata', node);
    }

    // an untagged sport=climbing node is ambiguous - it is either a climbing
    // spot, a gym or a business/venue (shop=*, office=*, club=*)
    else if (node.tags.sport === 'climbing') {
      if (node.tags.shop || node.tags.office || node.tags.club) {
        // shops, offices and clubs are ignored
      } else if (
        node.tags.man_made ||
        node.tags.building ||
        node.tags.name?.match(/gym/i) ||
        node.tags.opening_hours ||
        node.tags.phone ||
        node.tags['addr:street']
      ) {
        addRecord('gym', node);
      } else {
        addRecord('crag', node); //this needs tweaking
      }
    }

    // 150 k nodes (probably geometries of ways, etc)
    else {
      //addRecord('_otherNodes', node);
    }
  }

  for (const way of geojsons.way) {
    if (!way.tags || isClimbingDisallowed(way.tags)) continue;

    //
    if (isRoute(way.tags)) {
      addRecordWithLine('route', way);
    }

    //
    else if (isFerrata(way.tags)) {
      addRecordWithLine('ferrata', way);
    }

    //
    else if (
      (way.tags.leisure || (way.tags.building && !way.tags.shop)) &&
      hasClimbingTags(way.tags)
    ) {
      addRecord('gym', centerGeometry(way));
    }

    //
    else if (way.tags.climbing === 'area') {
      addRecord('area', centerGeometry(way)); // way climbing=area probably doesnt exist
    }

    // omit playground=climbingwall with sport=climbing
    else if (way.tags.playground) {
      continue;
    }

    // shop=*/office=*/club=* is allowed to carry sport=climbing, but it is a
    // business/venue, not a climbing spot - see #212
    else if (way.tags.shop || way.tags.office || way.tags.club) {
      // shops, offices and clubs are ignored
    }

    //
    else if (way.tags.climbing || way.tags.sport === 'climbing') {
      addRecord('crag', centerGeometry(way));
    }

    // TODO 900 ways – parts of some climbing relations
    else {
      //addRecord('_otherWays', centerGeometry(way));
      // TODO way/167416816 is natural=cliff with parent relation type=site
    }
  }

  for (const relation of geojsons.relation) {
    if (!relation.tags || isClimbingDisallowed(relation.tags)) continue;

    // usually climbing=route + route=via_ferrata
    if (isFerrata(relation.tags)) {
      addRecord('ferrata', centerGeometry(relation));
    }

    // climbing=area, boulder, crag, route
    else if (relation.tags.climbing === 'area') {
      addRecord('area', centerGeometry(relation));
    }

    // usually a type=multipolygon relation
    else if (
      (relation.tags.leisure ||
        (relation.tags.building && !relation.tags.shop)) &&
      hasClimbingTags(relation.tags)
    ) {
      addRecord('gym', centerGeometry(relation));
    }

    // omit playground=climbingwall with sport=climbing
    else if (relation.tags.playground) {
      continue;
    }

    // shop=*/office=*/club=* is allowed to carry sport=climbing, but it is a
    // business/venue, not a climbing spot - see #212
    else if (relation.tags.shop || relation.tags.office || relation.tags.club) {
      // shops, offices and clubs are ignored
    }

    //
    else if (
      relation.tags.climbing ||
      relation.tags.sport === 'climbing' ||
      ((relation.tags.type === 'site' ||
        relation.tags.type === 'multipolygon') &&
        !relation.tags.building &&
        !relation.tags.leisure &&
        isClimbingRelated(relation))
    ) {
      addRecord('crag', centerGeometry(relation));
    }

    // TODO 4 items to debug
    else {
      // addRecord('_otherRelations', centerGeometry(relation));
    }

    // TODO no center -> write to log
  }

  return records;
};

const addCountryCodes = async (
  records: ClimbingFeaturesRow[],
  log: (message: string) => void,
) => {
  const start = performance.now();
  for (const record of records) {
    try {
      const code = await resolveCountryCode([record.lon, record.lat]); // takes 500ms for all 76k records
      record.countryCode = code && code !== 'None' ? code : null;
    } catch {
      record.countryCode = null;
    }
  }
  log(`Country codes resolved in ${Math.round(performance.now() - start)} ms`);
};

export const refreshClimbingTiles = async () => {
  const { getBuildLog, log } = buildLogFactory();
  const start = performance.now();
  const tileStats = queryTileStats();

  const data = await fetchFromOverpass();
  log(`Overpass elements: ${data.elements.length}`);

  const records = getNewRecords(data, log); // ~ 70k records
  log(`Records: ${records.length}`);

  await addCountryCodes(records, log);

  getDb().transaction(() => {
    getDb().prepare('DELETE FROM climbing_features').run();

    const columns = Object.keys(records[0]);
    const columnNames = columns.join(', ');
    const placeholders = columns.map((c) => `@${c}`).join(', ');

    const insertRecord = getDb().prepare<ClimbingFeaturesRow>(
      `INSERT INTO climbing_features (${columnNames}) VALUES (${placeholders})`,
    );

    for (const record of records) {
      insertRecord.run(record);
    }

    getDb().prepare('DELETE FROM climbing_tiles_cache').run();

    log('Caching tile 0/0/0');
    cacheTile000(records); // if not cached, it would take 166ms. Negligible now on sqlite, but let's keep it
  })();

  const buildDuration = Math.round(performance.now() - start);
  log(`Duration: ${buildDuration} ms`);
  log('Done.');

  addStats(data, getBuildLog(), buildDuration, tileStats, records);

  return getBuildLog();
};
