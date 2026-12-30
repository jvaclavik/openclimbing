import React from 'react';
import styled from '@emotion/styled';
import { icon, Sign } from './routing/instructions';
import { convertHexToRgba } from '../utils/colorUtils';
import { useUserSettingsContext } from '../utils/userSettings/UserSettingsContext';
import { toHumanDistance } from './helpers';

const List = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;

  li + li {
    border-top: 1px solid
      ${({ theme }) => convertHexToRgba(theme.palette.primary.main, 0.08)};
  }
`;

const Row = styled.button`
  all: unset;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 10px 8px;
  border-radius: 10px;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &:hover,
  &:focus-visible {
    background: ${({ theme }) =>
      convertHexToRgba(theme.palette.text.secondary, 0.1)};
  }
`;

const IconTile = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  color: ${({ theme }) => theme.palette.primary.main};
  background: ${({ theme }) =>
    convertHexToRgba(theme.palette.primary.main, 0.1)};
`;

const Texts = styled.span`
  flex: 1;
  min-width: 0;
  line-height: 1.3;
`;

const Title = styled.span`
  display: block;
  font-weight: 600;
`;

const Secondary = styled.span`
  color: ${({ theme }) => theme.palette.text.secondary};
  font-size: 0.875rem;
  white-space: nowrap;
`;

export type Step = {
  sign: Sign;
  title: string;
  /** meters */
  distance: number;
};

type Props = {
  steps: Step[];
  onSelect: (index: number) => void;
};

export const Instructions = ({ steps, onSelect }: Props) => {
  const { isImperial } = useUserSettingsContext().userSettings;

  return (
    <List>
      {steps.map(({ sign, title, distance }, index) => {
        const Icon = icon(sign);
        return (
          <li key={index}>
            <Row type="button" onClick={() => onSelect(index)}>
              <IconTile>
                <Icon fontSize="small" />
              </IconTile>
              <Texts>
                <Title>{title}</Title>
              </Texts>
              {distance > 0 && (
                <Secondary>{toHumanDistance(isImperial, distance)}</Secondary>
              )}
            </Row>
          </li>
        );
      })}
    </List>
  );
};
