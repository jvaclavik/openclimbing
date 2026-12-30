import { GRADE_TABLE, gradeColors } from '../gradeData';
import { GRADE_SYSTEMS } from '../gradeSystems';
import { convertGrade } from '../routeGrade';
import { validateTags } from '../../../recent-changes/validateTags';

const COLUMNS = [
  'french',
  'yds_class',
  'finnish',
  'norwegian',
  'british_adjectival',
  'british_traditional',
  'ewbank',
  'brazilian',
  'saxon',
  'polish',
  'south_african',
  'russian',
];

// UIAA chart "Climbing grades compared": every plain grade allowed in the cell.
// French of 5 and the spelling of Brazilian VIsup differ on purpose, see gradeData.ts
const CHART: Record<string, string> = {
  '1': '1 | 5.0 | 1 | 1 | D | 1 | 1 2 3 | Isup | I | I | 1 2 3 | 1A 1B',
  '2': '2 | 5.1 5.2 | 2 | 2 | D | 2 | 4 5 6 7 | II | II | II | 4 5 6 7 | 2A 2B',
  '3': '3a 3b | 5.3 5.4 | 2+ | 3 | D | 3 | 8 9 10 | IIsup | III | III | 8 9 10 | 2B 3A',
  '4': '3c | 5.5 | 3 | 4- | VD | 4a | 11 12 | III | III | IV | 11 12 | 3B',
  '4+': '4a 4a+ | 5.6 | 4 | 4 | VD | 4a | 13 | IIIsup | IV | IV+ | 13 | 4A',
  '5-': '4b 4b+ | 5.6 5.7 | 4+ | 4 4+ | S | 4a 4b | 14 | IV | V | V- | 14 | 4A',
  '5': '4c 4c+ | 5.7 | 5- 5 | 4+ 5 | S | 4b | 15 | IV | V VI | V- V | 15 | 4A',
  '5+': '5a | 5.8 | 5 5+ | 5- 5 | HS | 4c | 15 16 | IV | VI VIIa | V V+ | 16 | 4A',
  '6-': '5a+ 5b | 5.9 | 5+ | 5 | VS | 4c 5a | 16 17 | IVsup | VIIa | V+ VI- | 17 | 4B',
  '6': '5b+ 5c | 5.9 5.10a | 5+ 6- | 5+ | HVS | 5a | 17 | V | VIIb | VI- | 18 | 4B',
  '6+': '5c+ 6a | 5.10a | 6- | 6- | HVS | 5a 5b | 18 | VI | VIIc | VI | 19 | 4B',
  '7-': '6a+ | 5.10b 5.10c | 6- 6 | 6 | E1 | 5b | 19 | VI VIsup | VIIIa | VI+ | 20 | 5A',
  '7': '6b | 5.10c 5.10d | 6 6+ | 6+ | E2 | 5b 5c | 20 | VIsup | VIIIb | VI.1 VI.1+ | 21 22 | 5A',
  '7+': '6b+ 6c | 5.11a | 6+ 7- | 7- | E3 | 5c | 21 22 | VIsup | VIIIc | VI.1+ VI.2 | 22 23 | 5A',
  '8-': '6c+ | 5.11b 5.11c | 7- | 7 | E3 | 5c 6a | 22 23 | 7a 7b 7c | IXa IXb | VI.2+ | 24 | 5B',
  '8': '7a | 5.11d | 7 | 7+ | E4 | 6a | 23 24 | 7c | IXb IXc | VI.3 | 25 | 5B',
  '8+': '7a+ 7b | 5.12a 5.12b | 7+ | 8- | E5 | 6a | 24 25 | 8a 8b | IXc Xa | VI.3+ VI.4 | 26 27 | 5B',
  '9-': '7b 7b+ | 5.12c | 8- 8 | 8 | E6 | 6b | 26 | 8c | Xa Xb | VI.4 VI.4+ | 27 28 | 6A',
  '9': '7c | 5.12d | 8 8+ | 8+ | E6 | 6b 6c | 27 | 9a | Xb Xc | VI.4+ VI.5 | 29 | 6A',
  '9+': '7c+ | 5.13a | 9- 9 | 8+ 9- | E7 | 6c | 28 | 9b 9c | Xc | VI.5 | 30 31 | 6A',
  '10-':
    '8a | 5.13b 5.13c | 9 9+ | 9- | E8 | 7a | 29 30 | 10a | XIa | VI.5+ | 31 32 | 6B',
  '10': '8a+ 8b | 5.13c 5.13d | 10- 10 | 9 | E9 | 7a | 30 31 | 10b | XIb | VI.6 | 32 33 | 6B',
  '10+':
    '8b+ | 5.14a | 10 10+ | 9+ | E10 | 7b | 32 | 10c 11a | XIc | VI.6+ | 34 | 6B',
  '11-':
    '8c+ | 5.14b | 11- | 10- | E11 | 7b | 33 | 11b | XIIa | VI.7 | 35 | 7A',
  '11': '9a | 5.14c | 11 | 10- 10 | E12 | 7b | 34 | 11c | XIIb | VI.7+ | 36 | 7A',
  '11+':
    '9a 9a+ | 5.14d 5.15a | 11+ | 10 10+ | E12 | 7c | 35 36 | 11c 12a | XIIc | VI.8 | 37 38 | 7A',
  '12-':
    '9b | 5.15b | 12- | 10+ | E12 | 7c | 37 | 12b | XIIIa | VI.8+ | 38 39 | 7B',
  '12': '9b+ | 5.15c | 12 | 11- | E12 | 7c | 38 | 12c | XIIIb | VI.9 | 40 | 7B',
  '12+':
    '9c | 5.15d | 12+ | 11 | E12 | 7c | 39 | >12c | XIIIc | VI.9+ | >40 | 7B',
};

const SEPARATE_PREFIX: Record<string, string> = {
  yds_class: '5.',
  polish: 'VI.',
};

// `5.10b/c`, `5.9/10a` and `VI.1/1+` are short for two plain grades
const toPlainGrades = (system: string, value: string) => {
  const [first, second] = value.split('/');
  if (!second) return [first];
  if (/^[a-d]$/.test(second)) return [first, first.slice(0, -1) + second];
  const isShort = /^\d/.test(second) && SEPARATE_PREFIX[system];
  return [first, isShort ? SEPARATE_PREFIX[system] + second : second];
};

const chartRows = Object.entries(CHART).map(([uiaa, row]) => ({
  uiaa,
  cells: row.split(' | ').map((cell) => cell.split(' ')),
}));

// the chart does not split I, II and III, the table does
const coveredGrades = (uiaa: string) =>
  /^[123]$/.test(uiaa) ? [`${uiaa}-`, uiaa, `${uiaa}+`] : [uiaa];

describe('grade conversion table', () => {
  it('has a value for every grade system in every row', () => {
    expect(Object.keys(GRADE_TABLE)).toEqual(GRADE_SYSTEMS.map((s) => s.key));
    Object.values(GRADE_TABLE).forEach((column) => {
      expect(column).toHaveLength(GRADE_TABLE.uiaa.length);
      expect(column.every(Boolean)).toBe(true);
    });
  });

  // the histogram in climbing tiles has 7 bits for the row index
  it('fits into the tile histogram', () => {
    expect(GRADE_TABLE.uiaa.length).toBeLessThanOrEqual(128);
  });

  it('has a color for every UIAA grade', () => {
    expect(GRADE_TABLE.uiaa.filter((g) => !gradeColors[g])).toEqual([]);
  });

  it.each(chartRows)('converts UIAA $uiaa as in the chart', (row) => {
    COLUMNS.forEach((system, i) => {
      const converted = convertGrade('uiaa', system, row.uiaa);
      const outsideOfCell = toPlainGrades(system, converted).filter(
        (grade) => !row.cells[i].includes(grade),
      );
      expect({ system, converted, outsideOfCell }).toEqual({
        system,
        converted,
        outsideOfCell: [],
      });
    });
  });

  it.each(COLUMNS)('converts %s back to a UIAA row of the chart', (system) => {
    const i = COLUMNS.indexOf(system);
    const wrong = [...new Set(chartRows.flatMap(({ cells }) => cells[i]))]
      .map((grade) => ({
        grade,
        converted: convertGrade(system, 'uiaa', grade),
        expected: chartRows
          .filter(({ cells }) => cells[i].includes(grade))
          .flatMap(({ uiaa }) => coveredGrades(uiaa)),
      }))
      .filter(
        ({ converted, expected }) =>
          !toPlainGrades('uiaa', converted).some((g) => expected.includes(g)),
      );
    expect(wrong).toEqual([]);
  });

  it.each([
    ['4a', '5.6'],
    ['5a', '5.8'],
    ['6a', '5.10a'],
    ['6b', '5.10c'],
    ['7a', '5.11d'],
    ['7c', '5.12d'],
    ['8a', '5.13b'],
    ['8b', '5.13d'],
    ['9a', '5.14c'],
  ])('converts French %s to YDS %s', (french, yds) => {
    expect(convertGrade('french', 'yds_class', french)).toBe(yds);
  });

  it.each(GRADE_SYSTEMS.map(({ key }) => key))(
    'keeps equal %s grades together',
    (system) => {
      const blocks = GRADE_TABLE[system].filter(
        (grade, i, column) => grade !== column[i - 1],
      );
      expect(blocks).toEqual([...new Set(blocks)]);
    },
  );

  it.each(['french', 'yds_class', 'ewbank'])(
    'offers only valid %s tag values',
    (system) => {
      const invalid = GRADE_TABLE[system].filter(
        (grade) =>
          !grade.startsWith('>') &&
          validateTags(
            {
              climbing: 'route',
              name: 'Route',
              [`climbing:grade:${system}`]: grade,
            },
            'node',
          ).length > 0,
      );
      expect(invalid).toEqual([]);
    },
  );
});
