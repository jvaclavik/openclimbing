import styled from '@emotion/styled';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { tint } from '../../utils/panelUi';

export const IconTile = styled.span<{ $small?: boolean }>`
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: ${({ $small }) => ($small ? 28 : 36)}px;
  height: ${({ $small }) => ($small ? 28 : 36)}px;
  border-radius: 10px;
  background-color: ${({ theme }) => tint(theme, 0.06)};
`;

export const Chevron = styled(ChevronRightIcon)`
  flex: none;
  font-size: 20px;
  color: ${({ theme }) => theme.palette.text.secondary};
  transition:
    transform 0.15s ease,
    color 0.15s ease;
`;
