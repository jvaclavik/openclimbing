import React from 'react';
import styled from '@emotion/styled';
import { Box, Collapse } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { usePersistedState } from '../utils/usePersistedState';
import { Card } from './Card';

const Toggle = styled.button`
  all: unset;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 14px 16px;
  border-radius: 16px;
  font-size: 17px;
  font-weight: 700;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.palette.primary.main};
    outline-offset: -2px;
  }
`;

const Count = styled.span`
  flex: 1;
  font-weight: 400;
  font-size: 15px;
  color: ${({ theme }) => theme.palette.text.secondary};
`;

type Props = {
  title: string;
  count: number;
  /** the choice of the user is remembered */
  storageKey: string;
  isOpenByDefault: boolean;
  children: React.ReactNode;
};

export const CollapsibleCard = (props: Props) => {
  const { title, count, storageKey, isOpenByDefault, children } = props;
  const [isOpen, setIsOpen] = usePersistedState(storageKey, isOpenByDefault);

  return (
    <Card $padding="0">
      <Toggle
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        {title}
        <Count>{count}</Count>
        <ExpandMoreIcon
          sx={{
            transform: isOpen ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.2s',
          }}
        />
      </Toggle>
      <Collapse in={isOpen} timeout={200} unmountOnExit>
        <Box sx={{ px: 1, pb: 1 }}>{children}</Box>
      </Collapse>
    </Card>
  );
};
