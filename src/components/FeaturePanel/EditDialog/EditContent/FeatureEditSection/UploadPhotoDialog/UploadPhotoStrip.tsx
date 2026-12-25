import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  ButtonBase,
  CircularProgress,
  Collapse,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import AddPhotoAlternateOutlined from '@mui/icons-material/AddPhotoAlternateOutlined';
import CheckCircle from '@mui/icons-material/CheckCircle';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import ExpandMore from '@mui/icons-material/ExpandMore';
import { t } from '../../../../../../services/intl';
import { markEditDialogForResume } from '../../../../../../services/wikimedia/auth/oauthFlow';
import type { ReviewPhoto } from './useUploadDialogState';

const THUMB_SIZE = 76;

const thumbSx = {
  width: THUMB_SIZE,
  height: THUMB_SIZE,
  borderRadius: 1,
  overflow: 'hidden',
  bgcolor: 'action.hover',
};

const ThumbImage: React.FC<{ file: File }> = ({ file }) => {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  if (!url) return null;
  return (
    <Box
      component="img"
      src={url}
      alt=""
      decoding="async"
      // otherwise the browser drags the image as a file, which the drop zone
      // of the edit dialog would take for a new photo
      draggable={false}
      sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
    />
  );
};

const PositionBadge: React.FC<{ position: number; uploaded: boolean }> = ({
  position,
  uploaded,
}) => (
  <Box
    sx={{
      position: 'absolute',
      top: 4,
      left: 4,
      minWidth: 20,
      height: 20,
      px: 0.5,
      borderRadius: 10,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      bgcolor: 'rgba(0, 0, 0, 0.65)',
      color: '#fff',
      fontSize: 12,
      pointerEvents: 'none',
    }}
  >
    {uploaded ? <CheckCircle sx={{ fontSize: 14 }} /> : position}
  </Box>
);

/** Native drag & drop doesn't work on touch screens or with a keyboard. */
const MoveButton: React.FC<{
  label: string;
  side: 'left' | 'right';
  onClick: () => void;
  children: React.ReactNode;
}> = ({ label, side, onClick, children }) => (
  <Tooltip title={label}>
    <IconButton
      size="small"
      aria-label={label}
      onClick={onClick}
      sx={{
        position: 'absolute',
        bottom: 4,
        [side]: 4,
        p: 0.25,
        color: '#fff',
        bgcolor: 'rgba(0, 0, 0, 0.65)',
        '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.85)' },
      }}
    >
      {children}
    </IconButton>
  </Tooltip>
);

const AddPhotosButton: React.FC<{
  isAdding: boolean;
  onAddFiles: (files: File[]) => void;
}> = ({ isAdding, onAddFiles }) => (
  <Button
    component="label"
    size="small"
    onClick={() => markEditDialogForResume()}
    startIcon={
      isAdding ? <CircularProgress size={16} /> : <AddPhotoAlternateOutlined />
    }
    sx={{ ml: 'auto' }}
  >
    {t('uploaddialog.add_photos')}
    <input
      type="file"
      hidden
      multiple
      accept="image/*,.heic,.heif"
      onChange={(e) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = '';
        if (files.length) onAddFiles(files);
      }}
    />
  </Button>
);

type ThumbProps = {
  photo: ReviewPhoto;
  index: number;
  total: number;
  selected: boolean;
  uploaded: boolean;
  disabled: boolean;
  canMoveEarlier: boolean;
  dragged: boolean;
  onSelect: (index: number) => void;
  onMove: (from: number, to: number) => void;
  setDraggedId: (id: number | null) => void;
  onDraggedOver: () => void;
};

const PhotoThumb: React.FC<ThumbProps> = ({
  photo,
  index,
  total,
  selected,
  uploaded,
  disabled,
  canMoveEarlier,
  dragged,
  onSelect,
  onMove,
  setDraggedId,
  onDraggedOver,
}) => {
  const editable = !disabled && !uploaded;
  return (
    <Box
      draggable={editable && total > 1}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        // Firefox needs some data; empty text can't end up in an input
        e.dataTransfer.setData('text/plain', '');
        setDraggedId(photo.id);
      }}
      onDragEnter={onDraggedOver}
      onDragEnd={() => setDraggedId(null)}
      sx={{ position: 'relative', opacity: dragged ? 0.4 : 1 }}
    >
      <ButtonBase
        component="div"
        disabled={!editable}
        aria-label={t('uploaddialog.photo_progress', {
          current: index + 1,
          total,
        })}
        aria-current={selected}
        onClick={() => onSelect(index)}
        sx={{
          ...thumbSx,
          cursor: total > 1 ? 'grab' : 'pointer',
          outline: selected ? '3px solid' : 'none',
          outlineColor: 'primary.main',
          opacity: uploaded ? 0.5 : 1,
        }}
      >
        <ThumbImage file={photo.prepared.file} />
      </ButtonBase>
      <PositionBadge position={index + 1} uploaded={uploaded} />
      {selected && editable && canMoveEarlier && (
        <MoveButton
          label={t('uploaddialog.move_earlier')}
          side="left"
          onClick={() => onMove(index, index - 1)}
        >
          <ChevronLeft fontSize="small" />
        </MoveButton>
      )}
      {selected && editable && index < total - 1 && (
        <MoveButton
          label={t('uploaddialog.move_later')}
          side="right"
          onClick={() => onMove(index, index + 1)}
        >
          <ChevronRight fontSize="small" />
        </MoveButton>
      )}
    </Box>
  );
};

type Props = {
  photos: ReviewPhoto[];
  currentIndex: number;
  /** Already uploaded photos (after a failed attempt) can't be moved. */
  uploadedCount: number;
  disabled: boolean;
  isAdding: boolean;
  onSelect: (index: number) => void;
  onMove: (from: number, to: number) => void;
  onAddFiles: (files: File[]) => void;
};

/**
 * Collapsed by default. Shows photos in the upload order – click to edit, drag
 * to reorder.
 */
export const UploadPhotoStrip: React.FC<Props> = ({
  photos,
  currentIndex,
  uploadedCount,
  disabled,
  isAdding,
  onSelect,
  onMove,
  onAddFiles,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [draggedId, setDraggedId] = useState<number | null>(null);

  // the dragged photo moves right away, so the result is visible before drop
  const moveDraggedTo = (index: number) => {
    const from = photos.findIndex(({ id }) => id === draggedId);
    if (from !== -1) onMove(from, index);
  };

  return (
    <div>
      <Box sx={{ display: 'flex', flexWrap: 'wrap' }}>
        {photos.length > 1 && (
          <Button
            size="small"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            startIcon={
              <ExpandMore
                sx={{
                  transform: expanded ? 'none' : 'rotate(-90deg)',
                  transition: 'transform 0.2s',
                }}
              />
            }
          >
            {t('uploaddialog.photo_order')}
          </Button>
        )}
        {!disabled && (
          <AddPhotosButton isAdding={isAdding} onAddFiles={onAddFiles} />
        )}
      </Box>
      <Collapse in={expanded && photos.length > 1} unmountOnExit>
        {/* padding, so that Collapse doesn't cut the outline of a thumb */}
        <Stack spacing={1} sx={{ p: 0.5, pt: 1 }}>
          <Box
            onDragOver={(e) => {
              if (draggedId !== null) e.preventDefault();
            }}
            onDrop={(e) => {
              if (draggedId !== null) e.preventDefault();
            }}
            sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}
          >
            {photos.map((photo, index) => (
              <PhotoThumb
                key={photo.id}
                photo={photo}
                index={index}
                total={photos.length}
                selected={index === currentIndex}
                uploaded={index < uploadedCount}
                disabled={disabled}
                canMoveEarlier={index > uploadedCount}
                dragged={photo.id === draggedId}
                onSelect={onSelect}
                onMove={onMove}
                setDraggedId={setDraggedId}
                onDraggedOver={() => moveDraggedTo(index)}
              />
            ))}
          </Box>
          {!disabled && (
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {t('uploaddialog.reorder_hint')}
            </Typography>
          )}
        </Stack>
      </Collapse>
    </div>
  );
};
