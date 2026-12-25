import styled from '@emotion/styled';

/** Box grouping related things in the panels of directions. */
export const Card = styled.section<{ $padding?: string }>`
  padding: ${({ $padding = '16px' }) => $padding};
  border-radius: 16px;
  border: 1px solid
    ${({ theme }) =>
      theme.palette.mode === 'dark'
        ? 'rgba(255, 255, 255, 0.1)'
        : 'rgba(0, 0, 0, 0.07)'};
  background: ${({ theme }) =>
    theme.palette.mode === 'dark' ? theme.palette.background.paper : '#fff'};
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
`;

export const CardDivider = styled.hr<{ $margin?: string }>`
  margin: ${({ $margin = '16px -16px' }) => $margin};
  border: 0;
  border-top: 1px solid
    ${({ theme }) =>
      theme.palette.mode === 'dark'
        ? 'rgba(255, 255, 255, 0.1)'
        : 'rgba(0, 0, 0, 0.07)'};
`;
