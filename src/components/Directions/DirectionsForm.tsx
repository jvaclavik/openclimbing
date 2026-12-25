import React from 'react';
import styled from '@emotion/styled';
import { Box, Button, IconButton, LinearProgress, Stack } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ControlPointIcon from '@mui/icons-material/ControlPoint';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import SearchIcon from '@mui/icons-material/Search';
import SwapVertIcon from '@mui/icons-material/SwapVert';
import { t } from '../../services/intl';
import { Option } from '../SearchBox/types';
import { HighlightedDropzoneHorizontal } from '../utils/useDragItems';
import { DirectionsAutocomplete } from './DirectionsAutocomplete';
import { useDirectionsContext } from './DirectionsContext';
import { CloseButton } from './helpers';
import { ModeToggler } from './ModeToggler';
import { getFilledPoints, isRoutable } from './pointsHelpers';
import { StyledPaper } from './Result';
import { RoutingResult } from './routing/types';
import { usePointerReorder } from './usePointerReorder';
import { usePointsActions, useReactToUrl, useRoute } from './useGetOnSubmit';

const DragHandle = styled.div`
  display: flex;
  align-items: center;
  align-self: stretch;
  width: 28px;
  flex-shrink: 0;
  color: ${({ theme }) => theme.palette.text.secondary};
  cursor: grab;
  touch-action: none;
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
};

const PointRow = ({
  point,
  index,
  count,
  handleProps,
  isDragged,
  dropIndex,
}: RowProps) => {
  const { removePoint } = usePointsActions();
  const isRemovable = count > 2 || point != null;

  return (
    <Box sx={{ position: 'relative', opacity: isDragged ? 0.5 : 1 }}>
      {dropIndex === index && (
        <HighlightedDropzoneHorizontal style={{ top: -4 }} />
      )}
      <Stack direction="row" sx={{ alignItems: 'center' }}>
        <DragHandle {...handleProps}>
          <DragIndicatorIcon />
        </DragHandle>
        <DirectionsAutocomplete
          value={point}
          label={getLabel(index, count)}
          pointIndex={index}
        />
        <IconButton
          size="small"
          aria-label={t('directions.remove_point')}
          title={t('directions.remove_point')}
          onClick={() => removePoint(index)}
          sx={{ visibility: isRemovable ? 'visible' : 'hidden' }}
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
  const { listRef, getHandleProps, draggedIndex, dropIndex } =
    usePointerReorder(movePoint);

  return (
    <Stack spacing={1} ref={listRef}>
      {points.map((point, index) => (
        <PointRow
          key={index}
          point={point}
          index={index}
          count={points.length}
          handleProps={getHandleProps(index)}
          isDragged={draggedIndex === index}
          dropIndex={dropIndex}
        />
      ))}
    </Stack>
  );
};

type Props = {
  setResult: (result: RoutingResult | null) => void;
  hideForm: boolean;
};

export const DirectionsForm = ({ setResult, hideForm }: Props) => {
  const { loading, mode, points, result } = useDirectionsContext();
  const { reverse, addEmpty, changeMode } = usePointsActions();
  const route = useRoute(setResult);
  useReactToUrl(setResult);

  if (hideForm) {
    return null;
  }

  // the route is found automatically, this is only for a repeated try
  const showRetry = !loading && !result && isRoutable(points);

  return (
    <StyledPaper elevation={3}>
      <Stack
        direction="row"
        spacing={1}
        sx={{ mb: 2, alignItems: 'center', justifyContent: 'space-between' }}
      >
        <ModeToggler value={mode} onChange={changeMode} />
        <CloseButton />
      </Stack>

      <PointsList />

      <Stack direction="row" sx={{ mt: 1, justifyContent: 'space-between' }}>
        <Button
          variant="text"
          startIcon={<ControlPointIcon />}
          onClick={addEmpty}
          disabled={!isRoutable(points)}
          size="small"
        >
          {t('directions.add_destination')}
        </Button>
        <Button
          variant="text"
          startIcon={<SwapVertIcon />}
          onClick={reverse}
          disabled={getFilledPoints(points).length === 0}
          size="small"
        >
          {t('directions.reverse')}
        </Button>
      </Stack>

      <Box sx={{ height: 4, mt: 1 }}>{loading && <LinearProgress />}</Box>

      {showRetry && (
        <Button
          variant="contained"
          fullWidth
          startIcon={<SearchIcon />}
          onClick={() => route(mode, getFilledPoints(points))}
        >
          {t('directions.get_directions')}
        </Button>
      )}
    </StyledPaper>
  );
};
