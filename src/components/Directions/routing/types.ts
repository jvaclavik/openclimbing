import { NamedBbox } from '../../../services/getCenter';
import { LonLat } from '../../../services/types';
import { Sign } from './instructions';

export type Profile = 'car' | 'bike' | 'walk';

export type RouterResponse = {
  /** seconds */
  time: number;
  /** meters */
  distance: number;
  /** meters */
  totalAscent: number;
  /** meters */
  totalDescent?: number;
  router: string;
  link: string;
  bbox: NamedBbox;
  geojson: GeoJSON.GeoJSON;
  instructions?: {
    /** meters */
    distance: number;
    heading: number;
    /** indexes to geojson coordinates */
    interval: [number, number];
    sign: Sign;
    street_name: string;
    text: string;
    /** milliseconds */
    time: number;
  }[];
};

export type RoutingResult = RouterResponse & {
  mode: Profile;
  points: LonLat[];
};

export class PointsTooFarError extends Error {
  constructor() {
    super('Points are too far from road network');
  }
}
