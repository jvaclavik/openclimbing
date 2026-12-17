import { buildPitchTicks, getPitchStyles } from '../multipitchTicks';

describe('getPitchStyles', () => {
  it('leads every pitch', () => {
    expect(getPitchStyles(3, 'lead_all', 'OS')).toEqual(['OS', 'OS', 'OS']);
  });

  it('alternates leads, starting with me', () => {
    expect(getPitchStyles(4, 'alternate_me_first', 'RP')).toEqual([
      'RP',
      'TR',
      'RP',
      'TR',
    ]);
  });

  it('alternates leads, starting with the partner', () => {
    expect(getPitchStyles(3, 'alternate_partner_first', 'OS')).toEqual([
      'TR',
      'OS',
      'TR',
    ]);
  });

  it('seconds every pitch', () => {
    expect(getPitchStyles(2, 'second_all', 'OS')).toEqual(['TR', 'TR']);
  });
});

describe('buildPitchTicks', () => {
  it('creates one tick per pitch with shared date and partners', () => {
    const pairing = { partners: 'with @alice' };
    expect(
      buildPitchTicks(
        ['n1', 'n2'],
        ['OS', 'TR'],
        '2026-12-17T10:00:00.000Z',
        pairing,
      ),
    ).toEqual([
      {
        shortId: 'n1',
        style: 'OS',
        timestamp: '2026-12-17T10:00:00.000Z',
        pairing,
      },
      {
        shortId: 'n2',
        style: 'TR',
        timestamp: '2026-12-17T10:00:00.000Z',
        pairing,
      },
    ]);
  });
});
