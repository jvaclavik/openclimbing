import styled from '@emotion/styled';
import React from 'react';
import { useMobileMode } from '../../helpers';
import { useFeaturePanelWidth } from '../../utils/featurePanelWidth';
import { MAP_CREDITS_CLASS, useMapChrome } from '../../utils/mapChromeRegistry';
import { usePanelShown } from '../../utils/usePanelShown';

const INSET = 2;

const Container = styled.div<{ $x: number; $y: number }>`
  position: absolute;
  bottom: 0;
  left: 0;
  padding: ${INSET}px;
  gap: ${INSET}px;
  pointer-events: none;
  z-index: 999;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  transform: translate3d(${({ $x }) => $x}px, ${({ $y }) => -$y}px, 0);
`;

export const MapAttributionChrome = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const isMobile = useMobileMode();
  const panelShown = usePanelShown();
  const { drawerPeek, drawerPeekHeight } = useMapChrome();
  const featurePanelWidth = useFeaturePanelWidth();

  const x = !isMobile && panelShown ? featurePanelWidth : 0;
  const y = drawerPeek ? drawerPeekHeight : 0;

  return (
    <Container className={MAP_CREDITS_CLASS} $x={x} $y={y}>
      {children}
    </Container>
  );
};
