import React from 'react';
import styled from '@emotion/styled';

const List = styled.dl`
  display: flex;
  margin: 0;
`;

const Item = styled.div`
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column-reverse; // the value is above its label
  gap: 2px;

  & + & {
    margin-left: 12px;
    padding-left: 12px;
    border-left: 1px solid
      ${({ theme }) =>
        theme.palette.mode === 'dark'
          ? 'rgba(255, 255, 255, 0.14)'
          : 'rgba(0, 0, 0, 0.1)'};
  }
`;

const Label = styled.dt`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  line-height: 1.3;
  color: ${({ theme }) => theme.palette.text.secondary};
`;

const Value = styled.dd<{ $isLarge: boolean }>`
  margin: 0;
  white-space: nowrap;
  font-size: ${({ $isLarge }) => ($isLarge ? 20 : 17)}px;
  line-height: 1.2;
  font-weight: 700;
  font-variant-numeric: tabular-nums; // does not jump while counting down
`;

type Stat = [label: string, value: string];
type Props = { stats: Array<Stat | false>; isLarge?: boolean };

export const Stats = ({ stats, isLarge = false }: Props) => (
  <List>
    {stats
      .filter((stat): stat is Stat => !!stat)
      .map(([label, value]) => (
        <Item key={label}>
          <Label>{label}</Label>
          <Value $isLarge={isLarge}>{value}</Value>
        </Item>
      ))}
  </List>
);
