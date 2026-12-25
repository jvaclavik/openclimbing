import React from 'react';
import { useMobileMode } from '../helpers';
import { PanelContent, PanelScrollbars } from './PanelHelpers';

/**
 * Content of a MobilePageDrawer. On mobile the drawer itself is the scroller –
 * a nested one would compete with its drag gesture.
 */
export const ScrollablePanelContent = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const isMobileMode = useMobileMode();

  return (
    <PanelContent $grow={isMobileMode}>
      {isMobileMode ? children : <PanelScrollbars>{children}</PanelScrollbars>}
    </PanelContent>
  );
};
