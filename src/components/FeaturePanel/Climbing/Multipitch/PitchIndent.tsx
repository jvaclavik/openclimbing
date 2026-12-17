import styled from '@emotion/styled';

// How far pitch rows sit to the right of the route rows.
const INDENT = 32;
// Branch from the guide line to just before the pitch's number badge, which
// starts INDENT - guide x + 8px row padding = 21px right of the guide line.
const BRANCH = 18;
const LINE = 2;
// Reach over the 1px row separators above, so the line has no gaps.
const OVERLAP = 2;

/**
 * Indents a pitch row under its MultipitchGroupHeader and draws the tree
 * line: a vertical line that starts under the header's numbers, with a
 * branch to every pitch and a rounded end at the last one.
 *
 * `$guideLeft` is the x of the header numbers' centre relative to this
 * element, which depends on the margins of the list the rows are in.
 * `$dotted` draws a plain dotted line without a branch (a transition).
 */
export const PitchIndent = styled.div<{
  $guideLeft: number;
  $last?: boolean;
  $dotted?: boolean;
}>`
  position: relative;
  box-sizing: border-box;
  width: 100%;
  padding-left: ${INDENT}px;

  &::before {
    content: '';
    position: absolute;
    left: ${({ $guideLeft }) => $guideLeft - LINE / 2}px;
    top: -${OVERLAP}px;
    border-left: ${LINE}px ${({ $dotted }) => ($dotted ? 'dotted' : 'solid')}
      ${({ theme }) => theme.palette.action.disabled};
    ${({ $last, theme }) =>
      $last
        ? `
      height: calc(50% + ${LINE / 2 + OVERLAP}px);
      width: ${BRANCH}px;
      border-bottom: ${LINE}px solid ${theme.palette.action.disabled};
      border-bottom-left-radius: 8px;
    `
        : 'bottom: 0;'}
  }

  &::after {
    ${({ $last, $dotted, $guideLeft, theme }) =>
      $last || $dotted
        ? ''
        : `
      content: '';
      position: absolute;
      left: ${$guideLeft}px;
      top: calc(50% - ${LINE / 2}px);
      width: ${BRANCH - LINE / 2}px;
      border-top: ${LINE}px solid ${theme.palette.action.disabled};
    `}
  }
`;

/**
 * Start of the tree line inside the header row, from under the route
 * numbers down to the row's bottom edge. The header row must be
 * `position: relative`; `left` is the numbers' centre in that row.
 */
export const PitchGuideStart = styled.span<{ $left: number }>`
  position: absolute;
  left: ${({ $left }) => $left - LINE / 2}px;
  top: calc(50% + 10px);
  bottom: -1px;
  border-left: ${LINE}px solid ${({ theme }) => theme.palette.action.disabled};
`;
