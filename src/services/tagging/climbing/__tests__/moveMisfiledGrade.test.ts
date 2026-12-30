import { moveMisfiledGrade } from '../moveMisfiledGrade';

const UIAA = 'climbing:grade:uiaa';
const FRENCH = 'climbing:grade:french';

describe('moveMisfiledGrade', () => {
  it.each(['6a+', '6a+/6b', '6a+/b'])(
    'moves french grade %s entered as UIAA',
    (grade) => {
      expect(
        moveMisfiledGrade(
          [
            ['name', 'Maricarmen'],
            [UIAA, grade],
            ['sport', 'climbing'],
          ],
          'uiaa',
          'french',
        ),
      ).toEqual([
        ['name', 'Maricarmen'],
        [FRENCH, grade],
        ['sport', 'climbing'],
      ]);
    },
  );

  it.each(['6-', '6-/6', '5', 'VI+', 'nonsense', ''])(
    'keeps UIAA value "%s"',
    (grade) => {
      const entries: [string, string][] = [[UIAA, grade]];
      expect(moveMisfiledGrade(entries, 'uiaa', 'french')).toBe(entries);
      expect(moveMisfiledGrade(entries, 'uiaa', 'saxon')).toBe(entries);
    },
  );

  it('does not overwrite an existing grade', () => {
    const entries: [string, string][] = [
      [UIAA, '6a+'],
      [FRENCH, '6b'],
    ];
    expect(moveMisfiledGrade(entries, 'uiaa', 'french')).toBe(entries);
  });

  it('replaces an empty grade of the new system', () => {
    expect(
      moveMisfiledGrade(
        [
          [FRENCH, ''],
          [UIAA, '6a+'],
        ],
        'uiaa',
        'french',
      ),
    ).toEqual([[FRENCH, '6a+']]);
  });
});
