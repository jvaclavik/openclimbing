import styled from '@emotion/styled';
import { useCallback, useRef, type MutableRefObject, type Ref } from 'react';
import {
  getAltName,
  getLabel,
  getSecondaryLabel,
} from '../../helpers/featureLabel';
import { convertHexToRgba } from '../utils/colorUtils';
import { useFeatureContext } from '../utils/FeatureContext';
import { scaleWithPanelWidth } from '../utils/featurePanelWidth';
import { CONTENT_GAP } from '../utils/PanelHelpers';
import { BackChip } from './BackChip';
import { PoiDescription } from './helpers/PoiDescription';
import { BreadcrumbScroller, ParentItem, ParentLink } from './ParentLink';
import {
  QuickActions,
  QuickActionsRow,
  QuickActionsScroller,
} from './QuickActions/QuickActions';

const COLLAPSE_DISTANCE = 28;

const findScrollParent = (node: HTMLElement) => {
  let current = node.parentElement;
  while (current) {
    const { overflowY } = getComputedStyle(current);
    if (overflowY === 'auto' || overflowY === 'scroll') return current;
    current = current.parentElement;
  }
  return null;
};

const useCollapsingHeader = () => {
  const cleanupRef = useRef<(() => void) | null>(null);

  return useCallback((node: HTMLElement | null) => {
    cleanupRef.current?.();
    cleanupRef.current = null;
    if (!node) return;

    const scroller = findScrollParent(node);
    if (!scroller) return;

    // Shrinking the sticky header would otherwise make the browser pull
    // scrollTop back to keep the content below anchored, so the collapse lags.
    const previousAnchor = scroller.style.overflowAnchor;
    scroller.style.overflowAnchor = 'none';

    let frame = 0;
    const update = () => {
      frame = 0;
      const t = Math.min(
        1,
        Math.max(0, scroller.scrollTop / COLLAPSE_DISTANCE),
      );
      node.style.setProperty('--compact', t.toFixed(3));
      node.toggleAttribute('data-tight', scroller.scrollTop > 8);
    };
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };

    update();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    cleanupRef.current = () => {
      scroller.removeEventListener('scroll', onScroll);
      scroller.style.overflowAnchor = previousAnchor;
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
};

const StickyHeader = styled.header`
  position: sticky;
  top: 0;
  z-index: 5;
  flex-shrink: 0;
  background: ${({ theme }) => theme.palette.background.default};
  box-shadow:
    inset 0 -1px 0
      ${({ theme }) =>
        theme.palette.mode === 'dark'
          ? 'rgba(255, 255, 255, 0.08)'
          : 'rgba(0, 0, 0, 0.06)'},
    0 14px 28px -18px rgba(0, 0, 0, calc(var(--compact, 0) * 0.7));

  &::after {
    content: '';
    position: absolute;
    z-index: 1;
    left: 0;
    right: 0;
    top: 100%;
    height: 16px;
    pointer-events: none;
    background: linear-gradient(
      to bottom,
      ${({ theme }) => theme.palette.background.default},
      ${({ theme }) => convertHexToRgba(theme.palette.background.default, 0)}
    );
    opacity: var(--compact, 0);
  }

  ${ParentItem} {
    margin: 0 0 calc(10px - var(--compact, 0) * 3px);
  }

  ${BreadcrumbScroller} {
    width: 100%;
  }
`;

const Top = styled.div`
  /* 8px inset + 36px close button + 8px gap — actions sit below the button */
  padding: 8px 52px 0 ${CONTENT_GAP};
`;

const ActionsSlot = styled.div`
  padding: 0 ${CONTENT_GAP} calc(10px - var(--compact, 0) * 4px);

  && ${QuickActionsScroller} {
    margin-top: calc(8px - var(--compact, 0) * 4px);
    padding: 0;
    overflow-y: hidden;
  }

  ${QuickActionsRow} {
    gap: 6px;
  }

  .MuiChip-root {
    height: 26px;
    font-size: 12.5px;
    transition: none;
  }

  .MuiChip-label {
    overflow: hidden;
    white-space: nowrap;
    max-width: 11rem;
    padding-left: 8px;
    padding-right: 10px;
    font-size: 12.5px;
    line-height: 1;
    transition: none;
  }

  .MuiChip-icon {
    font-size: 16px;
    margin-left: 6px;
  }

  header[data-tight] & ${QuickActionsRow} {
    gap: 4px;
  }

  header[data-tight] & .MuiChip-root {
    width: 26px;
    min-width: 26px;
    padding: 0;
    justify-content: center;
  }

  header[data-tight] & .MuiChip-label {
    max-width: 0;
    opacity: 0;
    padding-left: 0;
    padding-right: 0;
  }

  header[data-tight] & .MuiChip-icon {
    margin: 0;
  }
`;

const Title = styled.h1<{ $deleted?: boolean }>`
  margin: 0;
  padding-bottom: 2px;
  min-width: 0;
  overflow: hidden;
  color: ${({ theme }) => theme.palette.text.primary};
  font-family: 'Piazzolla', sans-serif;
  font-weight: 560;
  font-size: max(
    16px,
    calc(${scaleWithPanelWidth(52, 42)} * (1 - var(--compact, 0) * 0.56))
  );
  line-height: 1.12;
  letter-spacing: -0.015em;
  text-wrap: balance;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  text-decoration: ${({ $deleted }) => ($deleted ? 'line-through' : 'none')};
`;

const Meta = styled.div`
  overflow: hidden;
  max-height: calc((1 - var(--compact, 0)) * 1.75rem);
  margin-top: calc((1 - var(--compact, 0)) * 3px);
  opacity: calc(1 - var(--compact, 0));
`;

const MetaLine = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
  color: ${({ theme }) => theme.palette.text.secondary};
  font-size: 13px;
  line-height: 1.3;
  white-space: nowrap;

  > span:first-child {
    flex: none;
  }
`;

const MetaExtra = styled.span<{ $deleted?: boolean }>`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  text-decoration: ${({ $deleted }) => ($deleted ? 'line-through' : 'none')};

  &::before {
    content: '·';
    margin-right: 6px;
    text-decoration: none;
  }
`;

type DesktopFeatureHeaderProps = {
  headingRef?: Ref<HTMLDivElement>;
};

export const DesktopFeatureHeader = ({
  headingRef,
}: DesktopFeatureHeaderProps) => {
  const bindCollapse = useCollapsingHeader();
  const { feature } = useFeatureContext();
  const label = getLabel(feature);
  const secondaryLabel = getSecondaryLabel(feature);
  const altName = getAltName(feature);
  const deleted = !!feature?.deleted;

  const setRef = useCallback(
    (node: HTMLElement | null) => {
      bindCollapse(node);
      if (typeof headingRef === 'function') {
        headingRef(node as HTMLDivElement | null);
      } else if (headingRef) {
        (headingRef as MutableRefObject<HTMLDivElement | null>).current =
          node as HTMLDivElement | null;
      }
    },
    [bindCollapse, headingRef],
  );

  return (
    <StickyHeader ref={setRef}>
      <Top>
        <BackChip compact />
        <ParentLink />
        <Title $deleted={deleted} title={label}>
          {label}
        </Title>
        <Meta>
          <MetaLine>
            <PoiDescription />
            {secondaryLabel && (
              <MetaExtra $deleted={deleted}>{secondaryLabel}</MetaExtra>
            )}
            {altName && <MetaExtra $deleted={deleted}>{altName}</MetaExtra>}
          </MetaLine>
        </Meta>
      </Top>
      <ActionsSlot>
        <QuickActions />
      </ActionsSlot>
    </StickyHeader>
  );
};
