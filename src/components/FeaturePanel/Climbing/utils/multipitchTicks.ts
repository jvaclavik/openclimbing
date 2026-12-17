import { ClimbingTick } from '../../../../types';
import { TickStyle } from '../types';

// Ticking a whole multi-pitch route creates one ordinary tick per pitch.
// Who led which pitch decides its style: led pitches get the climber's lead
// style, seconded pitches get top rope.

export type LeadPreset =
  | 'lead_all'
  | 'alternate_me_first'
  | 'alternate_partner_first'
  | 'second_all';

export const LEAD_PRESETS: LeadPreset[] = [
  'lead_all',
  'alternate_me_first',
  'alternate_partner_first',
  'second_all',
];

export const SECONDED_STYLE: TickStyle = 'TR';

const isLedByMe = (preset: LeadPreset, index: number) => {
  switch (preset) {
    case 'lead_all':
      return true;
    case 'alternate_me_first':
      return index % 2 === 0;
    case 'alternate_partner_first':
      return index % 2 === 1;
    default:
      return false;
  }
};

/** Style for each pitch, in pitch order. */
export const getPitchStyles = (
  count: number,
  preset: LeadPreset,
  leadStyle: TickStyle,
): TickStyle[] =>
  Array.from({ length: count }, (_, index) =>
    isLedByMe(preset, index) ? leadStyle : SECONDED_STYLE,
  );

/** One tick per pitch, all with the same date and partners. */
export const buildPitchTicks = (
  shortIds: string[],
  styles: TickStyle[],
  timestamp: string,
  pairing: Record<string, string> | null,
): Partial<ClimbingTick>[] =>
  shortIds.map((shortId, index) => ({
    shortId,
    style: styles[index] ?? null,
    timestamp,
    pairing,
  }));
