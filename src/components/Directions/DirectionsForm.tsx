import React, { useEffect, useRef } from 'react';
import styled from '@emotion/styled';
import { Box, Button, IconButton, Stack } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ControlPointIcon from '@mui/icons-material/ControlPoint';
import SearchIcon from '@mui/icons-material/Search';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import { t } from '../../services/intl';
import { Option } from '../SearchBox/types';
import { NO_SHEET_DRAG } from '../utils/Drawer';
import { HighlightedDropzoneHorizontal } from '../utils/useDragItems';
import { CardDivider } from './Card';
import { DirectionsAutocomplete } from './DirectionsAutocomplete';
import { useDirectionsContext } from './DirectionsContext';
import { listenLongPress, ScreenPosition } from './listenLongPress';
import { getFilledPoints, isRoutable } from './pointsHelpers';
import { PointMarker } from './PointMarker';
import { usePointerReorder } from './usePointerReorder';
import { usePointsActions, useRoute } from './useGetOnSubmit';
import { usePointMenu } from './usePointMenu';

const ROW_GAP = 12;

const DragHandle = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  align-self: stretch;
  flex-shrink: 0;
  color: ${({ theme }) => theme.palette.text.secondary};
  cursor: grab;
  // larger area for a finger, without moving the letter
  margin: 0 -12px;
  padding: 0 12px;

  &:active {
    cursor: grabbing;
  }
  // the drawer allows only horizontal panning in its content
  touch-action: none !important;
  & * {
    touch-action: none !important;
  }
`;

/** Letter of the point as in the map, connected with the next one by dots. */
const Letter = styled.div<{ $isLast: boolean }>`
  position: relative;
  display: flex;
  align-items: center;
  width: 24px;
  height: 40px;

  ${({ $isLast, theme }) =>
    $isLast
      ? ''
      : `&::after {
    content: '';
    position: absolute;
    left: 11px;
    top: 36px;
    height: ${ROW_GAP + 8}px;
    border-left: 2px dashed ${theme.palette.text.secondary};
    opacity: 0.4;
  }`}
`;

const getLabel = (index: number, count: number) => {
  if (index === 0) return t('directions.form.start_or_click');
  if (index === count - 1) return t('directions.form.destination');
  return t('directions.form.stop');
};

type RowProps = {
  point: Option | null;
  index: number;
  count: number;
  handleProps: React.HTMLAttributes<HTMLElement>;
  isDragged: boolean;
  dropIndex: number | undefined;
  onLongPress: (position: ScreenPosition) => void;
};

const useLongPress = (
  isEnabled: boolean,
  onLongPress: (position: ScreenPosition) => void,
) => {
  const ref = useRef<HTMLDivElement>(null);
  const onLongPressRef = useRef(onLongPress);
  onLongPressRef.current = onLongPress;

  useEffect(() => {
    if (!isEnabled) return undefined;
    return listenLongPress(ref.current, (position) =>
      onLongPressRef.current(position),
    );
  }, [isEnabled]);

  return ref;
};

const PointRow = ({
  point,
  index,
  count,
  handleProps,
  isDragged,
  dropIndex,
  onLongPress,
}: RowProps) => {
  const { removePoint } = usePointsActions();
  const isRemovable = count > 2 || point != null;
  const handleRef = useLongPress(isRemovable, onLongPress);
  const noSheetDrag = { [NO_SHEET_DRAG]: true };

  return (
    <Box sx={{ position: 'relative', opacity: isDragged ? 0.5 : 1 }}>
      {dropIndex === index && (
        <HighlightedDropzoneHorizontal style={{ top: -4 }} />
      )}
      <Stack direction="row" sx={{ alignItems: 'center' }}>
        <DragHandle
          ref={handleRef}
          data-testid="drag-point"
          {...handleProps}
          {...noSheetDrag}
        >
          <Letter $isLast={index === count - 1}>
            <PointMarker index={index} isDestination={index === count - 1} />
          </Letter>
        </DragHandle>
        <Box sx={{ flex: 1, minWidth: 0, ml: 1.5, mr: 0.5 }}>
          <DirectionsAutocomplete
            value={point}
            label={getLabel(index, count)}
            pointIndex={index}
          />
        </Box>
        <IconButton
          size="small"
          aria-label={t('directions.remove_point')}
          title={t('directions.remove_point')}
          onClick={() => removePoint(index)}
          sx={{
            visibility: isRemovable ? 'visible' : 'hidden',
            ml: 0.5,
            mr: -1,
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Stack>
      {index === count - 1 && dropIndex === count && (
        <HighlightedDropzoneHorizontal style={{ bottom: -4 }} />
      )}
    </Box>
  );
};

const PointsList = () => {
  const { points } = useDirectionsContext();
  const { movePoint } = usePointsActions();
  const { listRef, getHandleProps, cancelDrag, draggedIndex, dropIndex } =
    usePointerReorder(movePoint);
  const { openMenu, menu } = usePointMenu();

  return (
    <>
      <Stack sx={{ gap: `${ROW_GAP}px` }} ref={listRef}>
        {points.map((point, index) => (
          <PointRow
            key={index}
            point={point}
            index={index}
            count={points.length}
            handleProps={getHandleProps(index)}
            isDragged={draggedIndex === index}
            dropIndex={dropIndex}
            onLongPress={(position) => {
              cancelDrag();
              openMenu(index, position);
            }}
          />
        ))}
      </Stack>
      {menu}
    </>
  );
};

export const DirectionsForm = () => {
  const { loading, mode, points, result, setResult } = useDirectionsContext();
  const { reverse, addEmpty } = usePointsActions();
  const route = useRoute(setResult);

  // the route is found automatically, this is only for a repeated try
  const showRetry = !loading && !result && isRoutable(points);

  return (
    <div>
      <PointsList />

      <CardDivider $margin="16px -16px 8px" />
      <Stack direction="row" sx={{ gap: 1, mb: -1 }}>
        <Button
          variant="text"
          startIcon={<ControlPointIcon />}
          onClick={addEmpty}
          disabled={!isRoutable(points)}
          fullWidth
          sx={{ height: 44 }}
        >
          {t('directions.add_destination')}
        </Button>
        <Button
          variant="text"
          startIcon={<SwapVertIcon />}
          onClick={reverse}
          disabled={getFilledPoints(points).length === 0}
          fullWidth
          sx={{ height: 44 }}
        >
          {t('directions.reverse')}
        </Button>
      </Stack>

      {showRetry && (
        <Button
          variant="contained"
          fullWidth
          startIcon={<SearchIcon />}
          onClick={() => route(mode, getFilledPoints(points))}
          sx={{ mt: 2 }}
        >
          {t('directions.get_directions')}
        </Button>
      )}
    </div>
  );
};
