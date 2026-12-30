import { GRADE_TABLE } from '../../tagging/climbing/gradeData';
import { validateTags } from '../validateTags';

const isValid = (grade: string) =>
  validateTags(
    { climbing: 'route', name: 'Route', 'climbing:grade:french': grade },
    'node',
  ).length === 0;

describe('climbing:grade:french', () => {
  it.each(['3', '5', '5+', '6a', '6a+', '7c/8a', '10a'])(
    'accepts %s',
    (grade) => expect(isValid(grade)).toBe(true),
  );

  it.each(['V3', '6d', '6A', 'abc'])('rejects %s', (grade) =>
    expect(isValid(grade)).toBe(false),
  );

  it('accepts every grade offered in the editor', () => {
    const offered = GRADE_TABLE.french.filter((grade) => !/^>/.test(grade));
    expect(offered.filter((grade) => !isValid(grade))).toEqual([]);
  });
});
