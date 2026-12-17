import styled from '@emotion/styled';

const INDENT = 16;

/**
 * Indents a pitch row under its MultipitchGroupHeader and draws a guide line
 * from the header's icon down to the last pitch, like a tree.
 *
 * `$guideLeft` is the x of the header icon's centre relative to this element,
 * which depends on the margins of the list the rows are in.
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
    left: ${({ $guideLeft }) => $guideLeft - 1}px;
    top: 0;
    bottom: ${({ $last }) => ($last ? '50%' : '0')};
    border-left: 2px ${({ $dotted }) => ($dotted ? 'dotted' : 'solid')}
      ${({ theme }) => theme.palette.action.disabled};
  }
`;
