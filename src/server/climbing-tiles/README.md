# Climbing Tiles

Vector GEOJSON TILES of custom design:

- Almost every feature related to climbing is displayed with crag icon (▲) over the map, `climbing=area` with the double mountain icon (⛰️).
  - Areas are rendered up to two levels deep - areas and super-areas.
  - Areas win the symbol collision over crags, until `AREA_HANDOVER_ZOOM` where they disappear and their crags take over. Without it an area with a single crag (same center, same `routeCount`) would never be visible.
- Features with images are blue/red.
- Routes are colored according to their grade in any classification system.
- via ferratas and climbing gyms are shown with separate icons.
- Full definition [here](https://github.com/zbycz/osmapp/blob/bcad4d2/src/server/climbing-tiles/refreshClimbingTiles.ts#L50-L166)
- How it looks: https://wiki.openstreetmap.org/wiki/Openclimbing.org#Gallery

Since March 2026 the whole stack is based on one SQLite database ([#1466](https://github.com/zbycz/osmapp/pull/1466)). Previously we used XATA Lite free tier for ~1 year, see details at the bottom.

Three layers of caches:

1. server cache - DB table `climbing_tiles_cache`
2. cdn cache - Cloudflare cache via Page Rule
3. browser cache - both on browser level, and on the application level via `fetchJson()`

We serve ~1000 tile requests/day, server cache HITS are ~1ms, MISSes ~12ms.

## Setup

1. set ENVs \
   `NEXT_PUBLIC_ENABLE_CLIMBING_TILES=true` \
   `NEXT_PUBLIC_CLIMBING_TILES_LOCAL=true`
2. run `/api/climbing-tiles/refresh` to get data from overpass and populate the DB (in average 90 seconds for the whole refresh). The `db.sqlite` is created automatically in `/data` folder.
3. open browser and choose the `Climbing` layer - if configured correctly, second line shows refresh date, not "lite"

## Architecture Docs

`/api/climbing-tiles/refresh`:

- download overpass query – all `climbing*=*`, `sport=climbing` and via ferrata elements (same filter as the [osmium seed](https://github.com/zbycz/openclimbing-osmium-import) and the [minutely replication](https://github.com/zbycz/openclimbing-minutely-replication/blob/main/src/utils/filter.ts)) and all relation members
- contruct full geometries from OSM elements - `overpassToGeojsons()`
- filter only relevant data + create SQL records (each record also stores the raw OSM `tags` as JSON, and for relations the `members` array as JSON)
- insert the records them in `climbing_features` table
- clear `climbing_tiles_cache` table

`/api/climbing-tiles/get`:

- returns a single full feature as a GeoJSON `Feature` (`type: 'Feature'`) built only from the local SQLite DB - no overpass/OSM call
- identify the feature by `?id=<id>` where `id` is an OSM url id (`way/123`), a short id (`w123`) or a mapId (`1231`); or by `?osmType=<node|way|relation>&osmId=<id>`
- computed/included fields: `geometry`, `center`, `bbox`, `osmMeta`, raw `tags`, relation `members`, resolved `memberFeatures` (recursive tree from DB) and `parentFeatures` (parentId chain), `imageDefs` (photos / topo paths, merged from members), `countryCode` (root feature) and `properties` (decoded histogram, attributes, grade, routeCount, ...)
- `bbox` is `[w, s, e, n]` of the feature plus its whole `memberFeatures` subtree (root feature only) - relations store only their center point, so their real extent comes from the members; a feature without members degenerates to a point

`/api/climbing-tiles/tile`:

- we allow only zoom levels 0, 6, 9 and 12
- compute the BBOX from tile id
- fetch all `climbing_features` inside that BBOX
- for zooms 0+6 we `optimizeFeaturesToGrid()` spliting the tile to 500x500 cells, and returning only the one feature with maximal `routeCount`. Otherwise we would have to return all 60k rows for zoom 0.
- for zoom 9 we return all `type` (crags, areas, gyms) except for routes
- for zoom 12 we return even all routes
- unnamed via ferratas are returned only in zoom 12 - in zooms 0, 6 and 9 we keep just the named ones
- finally we cache that tile in `climbing_tiles_cache` table

`/api/climbing-tiles/crags.csv`:

- CSV (`;` separated) of `area` + `crag` **relations** of the given countries which have at least one route drawn on a photo (`routesWithPhoto > 0`), one line per relation
- columns `url;name;type;routes;horosvaz;lat;lon;country` - `horosvaz` is the horosvaz.cz link taken from whichever url or website tag holds it (`url`, `url:2`, `website`, `website:2`, `contact:website`, ...), empty when the crag has none; `country` is the `countryCode` resolved during refresh
- `type` is `crag`, `area` or `superarea` - OSM has only `climbing=area/crag`, so `superarea` is derived: an area which has another area among its members. `routes` is the (recursive) `routeCount`, `0` when unknown
- `?country=cz,sk` selects the countries (lowercase ISO 3166-1), defaults to `cz,sk`

Browser

- see `climbingTilesSource.ts`
- it requests a tile Z, when it reaches zoom (Z+1) in browser - this minimizes the number of needed requests
- for all available fields see `ClimbingTilesProperties` type
- algo - see `updateData()`
  - we `computeTiles` ids needed for viewport (eg. 6/10/11, 6/10/12)
  - fetch all tiles using `getTileJson()`
  - `doClimbingFilter`
  - `constructOutlines` (these are shown onHover for area/crag relations) - the hull is built from the whole `parentId` subtree, so a super-area spans its crags' routes too
  - `processFeature` - called on each feature - computes the color and grade in user's chosen grade system
  - finally `setData` in the maplibre GEOJSON source `CLIMBING_TILES_SOURCE`.

Many notes can be found in exploration pull requests - [see](https://github.com/search?q=repo%3Azbycz%2Fosmapp+in%3Atitle+climbingTiles&type=pullrequests&s=created&o=asc).

.

.

.

## OLD XATA setup, before we used local SQLite

~Our production needs were covered by [lite.xata.io free tier](https://xata.io/blog/postgres-free-tier). We served ~30 users/day = ~500 tile requests/day. XATA offers 15GB of storage (we used 23 MB) and continual uptime.~

~The response time sometimes goes up to tens of seconds, so we cache the tile in three layers: 1) DB table climbing_tiles_cache 2) Vercel CDN cache for 1h - cache hit around 20% 3) browser cache on the application level see `fetchJson()` caching implementaion.~

~With Xata we use two types of access:~

1. ~postgres connection - for refreshing tiles - inserting 65000 rows every night, split in 65 INSERT calls. Faster then REST, but can timeout in peak times.~
2. ~[REST JSON endpoint](https://lite.xata.io/docs/api-reference/db/db_branch_name/sql#sql-query) - for getting features or cached tiles.~

~There was also test of the postgres only version via NEON_DB - see [#1384](https://github.com/zbycz/osmapp/pull/1384).~
