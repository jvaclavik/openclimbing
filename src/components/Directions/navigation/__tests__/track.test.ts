import { Sign } from '../../routing/instructions';
import { RouterResponse } from '../../routing/types';
import { getAnnouncement, roundDistance } from '../announcements';
import {
  createTrack,
  getApproachBearing,
  getPassedViaCount,
  getProgress,
  getTrackBearing,
  getViaIndexAt,
  snapToTrack,
} from '../track';

const instruction = (
  sign: Sign,
  from: number,
  to: number,
  time: number,
): RouterResponse['instructions'][number] => ({
  sign,
  text: `sign ${sign}`,
  street_name: '',
  heading: 0,
  distance: 0,
  interval: [from, to],
  time: time * 1000,
});

// 0.001° of latitude is ~111 m: north, stop, east, finish
const track = createTrack({
  geojson: {
    type: 'LineString',
    coordinates: [
      [14, 50],
      [14, 50.01],
      [14, 50.02],
      [14.01, 50.02],
    ],
  },
  instructions: [
    instruction(0, 0, 1, 100),
    instruction(5, 1, 2, 100),
    instruction(2, 2, 3, 50),
    instruction(4, 3, 3, 0),
  ],
});

describe('track', () => {
  it('places a new stop between the right points', () => {
    expect(getViaIndexAt(track, 500)).toBe(1); // before the only stop
    expect(getViaIndexAt(track, 1500)).toBe(2);
  });

  it('knows the direction in which the user comes to a turn', () => {
    const [start, , turn] = track.maneuvers;
    expect(getApproachBearing(track, start)).toBeCloseTo(0);
    expect(getApproachBearing(track, turn)).toBeCloseTo(0); // not yet east
  });

  it('snaps a position to the closest place on the route', () => {
    const snap = snapToTrack(track, [14.0002, 50.005], 0, 40);
    expect(snap.offset).toBeCloseTo(14.3, 0);
    expect(snap.along).toBeCloseTo(556, -1);
    expect(snap.point[0]).toBeCloseTo(14, 6);
  });

  describe('route returning by the same road', () => {
    const createReturn = (turn: number) =>
      createTrack({
        geojson: {
          type: 'LineString',
          coordinates: [
            [14, 50],
            [14, turn],
            [14, 50],
          ],
        },
        instructions: [instruction(0, 0, 2, 100), instruction(4, 2, 2, 0)],
      });

    it('does not snap outside of the range around the last place', () => {
      const { along } = snapToTrack(
        createReturn(50.02),
        [14, 50.018],
        2300,
        40,
      );
      expect(along).toBeCloseTo(2446, -1);
    });

    it('stays on the return leg after the turn', () => {
      const { along } = snapToTrack(
        createReturn(50.002),
        [14, 50.0017],
        242,
        40,
      );
      expect(along).toBeCloseTo(256, 0);
    });

    it('goes through the turn there and back', () => {
      const back = createReturn(50.002);
      const lats = [0.5, 1, 1.5, 1.9, 1.9, 1.7, 1.2, 0.6, 0.1];
      let along = 0;
      const places = lats.map((lat) => {
        along = snapToTrack(back, [14, 50 + lat / 1000], along, 40).along;
        return Math.round((along / 111.2) * 10) / 10;
      });
      expect(places).toEqual([0.5, 1, 1.5, 1.9, 1.9, 2.3, 2.8, 3.4, 3.9]);
    });
  });

  it('keeps the current leg when the route returns by the same road', () => {
    const thereAndBack = createTrack({
      geojson: {
        type: 'LineString',
        coordinates: [
          [14, 50],
          [14, 50.02],
          [14, 50],
        ],
      },
      instructions: [instruction(0, 0, 2, 100), instruction(4, 2, 2, 0)],
    });
    const position: [number, number] = [14, 50.005];
    expect(snapToTrack(thereAndBack, position, 500, 40).along).toBeLessThan(
      600,
    );
    expect(snapToTrack(thereAndBack, position, 3800, 40).along).toBeGreaterThan(
      3800,
    );
  });

  it('computes the next maneuver and the remaining time', () => {
    const halfway = track.distances[1] / 2;
    const progress = getProgress(track, halfway);
    expect(progress.next.sign).toBe(5);
    expect(progress.distanceToNext).toBeCloseTo(halfway);
    expect(progress.remainingTime).toBeCloseTo(50 + 100 + 50);

    const end = getProgress(track, track.length);
    expect(end.next.sign).toBe(4);
    expect(end.remainingDistance).toBe(0);
    expect(end.remainingTime).toBe(0);
  });

  it('counts visited stops', () => {
    expect(getPassedViaCount(track, 100)).toBe(0);
    expect(getPassedViaCount(track, 1200)).toBe(1);
  });

  it('gives the direction of travel', () => {
    expect(getTrackBearing(track, 10)).toBeCloseTo(0);
    expect(getTrackBearing(track, track.distances[2] + 1)).toBeCloseTo(90);
    expect(getTrackBearing(track, track.length)).toBeCloseTo(90);
  });
});

describe('announcements', () => {
  const at = (distanceToNext: number) => ({
    ...getProgress(track, 0),
    distanceToNext,
  });

  it('announces each maneuver ahead and right before it, once', () => {
    const spoken = new Set<string>();
    const kinds = [900, 280, 250, 45, 20].map((distance) =>
      getAnnouncement('car', 5, at(distance), spoken),
    );
    expect(kinds).toEqual([undefined, 'far', undefined, 'near', undefined]);
  });

  it('announces sooner in a high speed', () => {
    expect(getAnnouncement('car', 30, at(850), new Set())).toBe('far');
    expect(getAnnouncement('car', 30, at(170), new Set())).toBe('near');
  });

  it('rounds distances', () => {
    expect([1234, 237, 87].map(roundDistance)).toEqual([1234, 250, 90]);
  });
});
