import styled from '@emotion/styled';
import {
  Box,
  Button,
  ButtonBase,
  Collapse,
  GlobalStyles,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import EditIcon from '@mui/icons-material/Edit';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ViewListOutlinedIcon from '@mui/icons-material/ViewListOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import type { MapMouseEvent, Popup } from 'maplibre-gl';
import Link from 'next/link';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getCountryFlag } from '../../services/getCountryFlag';
import { getInstantImage } from '../../services/images/getImageDefs';
import { t, tPlural } from '../../services/intl';
import { getGlobalMap } from '../../services/mapStorage';
import type { RecentChange } from '../../services/recent-changes/types';
import { getDifficulties } from '../../services/tagging/climbing/routeGrade';
import { ConvertedRouteDifficultyBadge } from '../FeaturePanel/Climbing/ConvertedRouteDifficultyBadge';
import { PoiIcon } from '../utils/icons/PoiIcon';
import { useEditInOpenClimbing } from './ChangeMenus';
import { useFocusedChange } from './FocusedChange';
import { ERROR_COLOR, formatRelativeTime, getFeaturePath } from './helpers';
import {
  markRecentChangePopupOpen,
  RECENT_CHANGES_LAYER_IDS,
} from './mapConsts';
import { problemMessage } from './ProblemList';
import { getPointId, setSelectedPoint } from './useRecentChangesMapLayer';

const POPUP_CLASS = 'recent-changes-popup';

const Card = styled.div`
  position: relative;
  width: 280px;
  overflow: hidden;
  border-radius: 12px;
  color: ${({ theme }) => theme.palette.text.primary};
  background: ${({ theme }) => theme.palette.background.paper};
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35);
  font-family: ${({ theme }) => theme.typography.fontFamily};
`;

const Photo = styled.img`
  display: block;
  width: 100%;
  height: auto;
  min-height: 80px;
  max-height: 240px;
  object-fit: contain;
  background: ${({ theme }) => theme.palette.action.hover};
`;

const buttonSx = {
  textTransform: 'none',
  fontWeight: 700,
  whiteSpace: 'nowrap',
} as const;
const secondarySx = { flex: 1, borderColor: 'divider' } as const;

const getPhotoUrl = (change: RecentChange) => {
  const [photo] = change.photos;
  return photo
    ? getInstantImage({ k: 'wikimedia_commons', v: photo.file })?.imageUrl
    : undefined;
};

const PopupContent = ({
  change,
  onClose,
}: {
  change: RecentChange;
  onClose: () => void;
}) => {
  const editInOpenClimbing = useEditInOpenClimbing();
  const { focusChange } = useFocusedChange();
  const photoUrl = getPhotoUrl(change);
  const difficulties = getDifficulties(change.tags);
  const { problems } = change;
  const errors = problems.filter(({ severity }) => severity === 'error').length;
  const [problemsOpen, setProblemsOpen] = useState(false);
  const problemTag = problems.find(({ key }) => key)?.key;
  const isDeleted = change.action === 'delete';
  const place = change.parents?.[0]?.name;

  return (
    <Card>
      {photoUrl && <Photo src={photoUrl} alt={change.name ?? ''} />}
      <IconButton
        size="small"
        aria-label="close"
        onClick={onClose}
        sx={{
          position: 'absolute',
          top: 6,
          right: 6,
          bgcolor: 'rgba(0, 0, 0, 0.45)',
          color: '#fff',
          '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.65)' },
        }}
      >
        <CloseIcon fontSize="small" />
      </IconButton>

      <Box sx={{ p: 1.5, pr: photoUrl ? 1.5 : 5 }}>
        <Typography
          variant="caption"
          component="div"
          sx={{ color: 'text.secondary', mb: 0.5 }}
        >
          {t(`recent_changes.action.${change.action}`)} ·{' '}
          {formatRelativeTime(change.timestamp)} · {change.user}
        </Typography>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <PoiIcon tags={change.tags} size={14} middle themed />
          <Typography
            sx={{
              flex: 1,
              minWidth: 0,
              fontWeight: 700,
              fontSize: 15,
              lineHeight: 1.25,
              textDecoration: isDeleted ? 'line-through' : undefined,
            }}
          >
            {change.name || t('recent_changes.unnamed')}
          </Typography>
          {difficulties?.length > 0 && (
            <ConvertedRouteDifficultyBadge routeDifficulties={difficulties} />
          )}
        </Stack>
        {(place || change.countryCode) && (
          <Typography
            variant="caption"
            component="div"
            noWrap
            sx={{ color: 'text.secondary', mt: 0.25 }}
          >
            {change.countryCode && getCountryFlag(change.countryCode)} {place}
          </Typography>
        )}
        {problems.length > 0 && (
          <>
            <ButtonBase
              onClick={() => setProblemsOpen((value) => !value)}
              aria-expanded={problemsOpen}
              sx={{
                mt: 0.5,
                gap: 0.25,
                borderRadius: 1,
                fontSize: 12,
                fontWeight: 700,
                color: errors ? ERROR_COLOR : 'warning.main',
              }}
            >
              ⚠{' '}
              {errors
                ? tPlural('recent_changes.problems_count', errors)
                : tPlural('recent_changes.warnings_count', problems.length)}
              <ExpandMoreIcon
                sx={{
                  fontSize: 16,
                  transform: problemsOpen ? 'rotate(180deg)' : undefined,
                  transition: 'transform 0.2s ease',
                }}
              />
            </ButtonBase>
            <Collapse in={problemsOpen} unmountOnExit timeout={150}>
              <Box
                component="ul"
                sx={{
                  m: 0,
                  mt: 0.5,
                  pl: 2.25,
                  maxHeight: 140,
                  overflow: 'auto',
                }}
              >
                {problems.map((problem) => (
                  <Typography
                    component="li"
                    variant="caption"
                    key={`${problem.id}-${problem.key}`}
                    sx={{
                      display: 'list-item',
                      color:
                        problem.severity === 'error'
                          ? 'error.main'
                          : 'text.secondary',
                    }}
                  >
                    {problemMessage(problem)}
                  </Typography>
                ))}
              </Box>
            </Collapse>
          </>
        )}

        <Button
          fullWidth
          size="small"
          variant="contained"
          disableElevation
          onClick={() => focusChange(change.key)}
          startIcon={<ViewListOutlinedIcon fontSize="small" />}
          sx={{ ...buttonSx, mt: 1.25 }}
        >
          {t('recent_changes.show_change')}
        </Button>
        {!isDeleted && (
          <Stack direction="row" spacing={0.75} sx={{ mt: 0.75 }}>
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              component={Link}
              href={getFeaturePath(change)}
              startIcon={<VisibilityOutlinedIcon fontSize="small" />}
              sx={{ ...buttonSx, ...secondarySx }}
            >
              {t('recent_changes.show_detail')}
            </Button>
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              onClick={() => editInOpenClimbing(change, problemTag)}
              startIcon={<EditIcon fontSize="small" />}
              sx={{ ...buttonSx, ...secondarySx }}
            >
              {t('recent_changes.edit_in_openclimbing')}
            </Button>
          </Stack>
        )}
      </Box>
    </Card>
  );
};

type Props = {
  change: RecentChange;
  lngLat: [number, number];
  onClose: () => void;
};

export const ChangeMapPopup = ({ change, lngLat, onClose }: Props) => {
  const [container] = useState(() => document.createElement('div'));
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const map = getGlobalMap();
    if (!map) return undefined;
    let popup: Popup | undefined;
    let cancelled = false;
    const releaseMapClicks = markRecentChangePopupOpen();

    // maplibre-gl touches `window` – loaded only in the browser
    import('maplibre-gl').then(({ Popup: MaplibrePopup }) => {
      if (cancelled) return;
      popup = new MaplibrePopup({
        className: POPUP_CLASS,
        closeButton: false,
        closeOnClick: false,
        maxWidth: 'none',
        offset: 14,
      })
        .setLngLat(lngLat)
        .setDOMContent(container)
        .addTo(map);
    });

    const onMapClick = (e: MapMouseEvent) => {
      const layers = RECENT_CHANGES_LAYER_IDS.filter((id) => map.getLayer(id));
      if (!map.queryRenderedFeatures(e.point, { layers }).length) {
        closeRef.current();
      }
    };
    map.on('click', onMapClick);
    setSelectedPoint(getPointId(change));

    return () => {
      cancelled = true;
      releaseMapClicks();
      map.off('click', onMapClick);
      popup?.remove();
      setSelectedPoint(null);
    };
  }, [container, change, lngLat]);

  return (
    <>
      <GlobalStyles
        styles={{
          [`.${POPUP_CLASS} .maplibregl-popup-content`]: {
            padding: 0,
            background: 'transparent',
            boxShadow: 'none',
          },
          [`.${POPUP_CLASS} .maplibregl-popup-tip`]: { display: 'none' },
        }}
      />
      {createPortal(
        <PopupContent change={change} onClose={onClose} />,
        container,
      )}
    </>
  );
};
