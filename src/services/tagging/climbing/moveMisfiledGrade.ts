import { GRADE_TABLE } from './gradeData';
import { GradeSystem } from './gradeSystems';
import { getOsmTagFromGradeSystem } from './routeGrade';
import { GRADE_PATTERNS } from '../../recent-changes/validateTags';

type TagsEntries = [string, string][];

// Accepts also ranges, either full (6a+/6b) or shortened (6a+/b)
const isInGradeTable = (system: GradeSystem, value: string) => {
  const grades = GRADE_TABLE[system] ?? [];
  if (grades.includes(value)) return true;

  const [first, ...rest] = value.split('/');
  const number = first.match(/^\d+/)?.[0] ?? '';
  return (
    grades.includes(first) &&
    rest.every(
      (part) =>
        grades.includes(part) ||
        (/^[a-z]/i.test(part) && grades.includes(`${number}${part}`)),
    )
  );
};

const isGradeInSystem = (system: GradeSystem, value: string) =>
  isInGradeTable(system, value) ||
  !!GRADE_PATTERNS[getOsmTagFromGradeSystem(system)]?.test(value);

/**
 * When the user enters a grade first and picks its grade system afterwards, the
 * grade is already stored under the previous system (climbing:grade:uiaa=6a+).
 * Moves it to the new system, but only if it makes no sense in the previous one
 * – switching the system is also just a display preference, so valid grades must
 * stay untouched.
 */
export const moveMisfiledGrade = (
  entries: TagsEntries,
  from: GradeSystem,
  to: GradeSystem,
): TagsEntries => {
  const fromKey = getOsmTagFromGradeSystem(from);
  const toKey = getOsmTagFromGradeSystem(to);
  const value = entries.find(([key]) => key === fromKey)?.[1]?.trim();

  if (
    !value ||
    from === to ||
    entries.some(([key, existing]) => key === toKey && existing) ||
    isGradeInSystem(from, value) ||
    !isGradeInSystem(to, value)
  ) {
    return entries;
  }

  return entries
    .filter(([key]) => key !== toKey)
    .map(([key, existing]) =>
      key === fromKey ? [toKey, value] : [key, existing],
    );
};
