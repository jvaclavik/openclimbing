import styled from '@emotion/styled';
import { Box, Collapse, Tooltip, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import GestureIcon from '@mui/icons-material/Gesture';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import React, { useEffect, useRef, useState } from 'react';
import { t } from '../../services/intl';
import type { Feature } from '../../services/types';
import { getDifficulties } from '../../services/tagging/climbing/routeGrade';
import { ConvertedRouteDifficultyBadge } from '../FeaturePanel/Climbing/ConvertedRouteDifficultyBadge';
import type { RecentChange } from '../../services/recent-changes/types';
import { useMobileMode } from '../helpers';
import { useFeatureContext } from '../utils/FeatureContext';
import { PoiIcon } from '../utils/icons/PoiIcon';
import { tint } from '../utils/panelUi';
import { ChangeDetail } from './ChangeDetail';
import { takeFocus, useFocusedChange } from './FocusedChange';
import { ChangeMenu, MoreButton, useContextMenu } from './ChangeMenus';
import { ProblemBadge } from './ProblemList';

const Line = styled.div`
  display: flex;
  align-items: center;
  gap: 2px;
`;

const Row = styled.button<{ $open: boolean; $flash: boolean }>`
  all: unset;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 34px;
  padding: 4px 8px;
  border-radius: 8px;
  cursor: pointer;
  background: ${({ theme, $open }) =>
    $open ? tint(theme, 0.05) : 'transparent'};
  box-shadow: inset 0 0 0 2px
    ${({ theme, $flash }) =>
      $flash ? theme.palette.primary.main : 'transparent'};
  transition:
    background 0.15s ease,
    box-shadow 0.6s ease;

  &:hover,
  &:focus-visible {
    background: ${({ theme }) => tint(theme, 0.06)};
  }
`;

const Chevron = styled(ExpandMoreIcon, {
  shouldForwardProp: (prop) => !prop.startsWith('$'),
})<{ $open: boolean }>`
  flex: 0 0 auto;
  color: ${({ theme }) => theme.palette.text.secondary};
  transform: rotate(${({ $open }) => ($open ? 180 : 0)}deg);
  transition: transform 0.2s ease;
`;

export const ChangeRow = ({ change }: { change: RecentChange }) => {
  const [open, setOpen] = useState(false);
  const [flash, setFlash] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const { focus } = useFocusedChange();

  useEffect(() => {
    if (!takeFocus(focus, change.key)) return;
    setOpen(true);
    setFlash(true);
    requestAnimationFrame(() =>
      rootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
    );
  }, [focus, change.key]);

  useEffect(() => {
    if (!flash) return undefined;
    const timeout = setTimeout(() => setFlash(false), 2500);
    return () => clearTimeout(timeout);
  }, [flash]);
  const { setPreview } = useFeatureContext();
  const { menuProps, openFromButton, onContextMenu } = useContextMenu();
  const mobileMode = useMobileMode();
  const difficulties = getDifficulties(change.tags);
  const isDeleted = change.action === 'delete';
  const hasLocation = change.lon !== undefined && change.lat !== undefined;

  const showPreview = () => {
    if (!mobileMode && hasLocation) {
      setPreview({ center: [change.lon, change.lat] } as Feature);
    }
  };

  return (
    <Box
      ref={rootRef}
      onMouseEnter={showPreview}
      onMouseLeave={() => setPreview(null)}
    >
      <Line onContextMenu={onContextMenu}>
        <Row
          type="button"
          $open={open}
          $flash={flash}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <Box
            sx={{
              display: 'flex',
              flex: '0 0 auto',
              width: 18,
              justifyContent: 'center',
            }}
          >
            <PoiIcon tags={change.tags} size={14} middle themed />
          </Box>
          <Typography
            noWrap
            variant="body2"
            sx={{
              flex: '1 1 auto',
              minWidth: 0,
              fontWeight: 600,
              textDecoration: isDeleted ? 'line-through' : undefined,
              color: isDeleted ? 'text.secondary' : undefined,
            }}
          >
            {change.name || (
              <Box
                component="span"
                sx={{ color: 'text.secondary', fontStyle: 'italic' }}
              >
                {t('recent_changes.unnamed')}
              </Box>
            )}
          </Typography>
          {change.hasTopo && (
            <Tooltip title={t('recent_changes.filter_topo_with')}>
              <GestureIcon sx={{ fontSize: 16, color: '#e53935' }} />
            </Tooltip>
          )}
          {!change.hasTopo && change.photos.length > 0 && (
            <Tooltip title={t('recent_changes.filter_photo')}>
              <PhotoCameraOutlinedIcon
                sx={{ fontSize: 16, color: 'text.secondary' }}
              />
            </Tooltip>
          )}
          <ProblemBadge problems={change.problems} />
          {difficulties?.length > 0 && (
            <ConvertedRouteDifficultyBadge routeDifficulties={difficulties} />
          )}
          <Chevron $open={open} fontSize="small" />
        </Row>
      </Line>
      <ChangeMenu change={change} menuProps={menuProps} />
      <Collapse in={open} unmountOnExit timeout={150}>
        <Box sx={{ pl: 1, pr: 0.5 }}>
          <ChangeDetail
            change={change}
            menuButton={<MoreButton onClick={openFromButton} />}
          />
        </Box>
      </Collapse>
    </Box>
  );
};
