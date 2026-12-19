import { Link, Stack, Tooltip, Typography } from '@mui/material';
import React from 'react';
import { t } from '../../services/intl';
import { TranslationId } from '../../services/types';
import { getApiId, getShortId, getUrlOsmId } from '../../services/helpers';
import { useSnackbar } from '../utils/SnackbarContext';
import { OSM_WEBSITE } from '../../services/osm/consts';

const TYPE_LABEL: Record<string, TranslationId> = {
  node: 'osmtype.node',
  way: 'osmtype.way',
  relation: 'osmtype.relation',
};

const TYPE_DESCRIPTION: Record<string, TranslationId> = {
  node: 'osmtype.node.description',
  way: 'osmtype.way.description',
  relation: 'osmtype.relation.description',
};

const CopyShortId = ({ shortId }: { shortId: string }) => {
  const { showToast } = useSnackbar();
  return (
    <Link
      component="button"
      type="button"
      color="inherit"
      underline="always"
      sx={{ alignSelf: 'flex-start', font: 'inherit' }}
      onClick={async (event) => {
        event.stopPropagation();
        try {
          await navigator.clipboard.writeText(shortId);
          showToast(`${t('sharedialog.copied')} ${shortId}`, 'success');
        } catch {
          // clipboard can be blocked outside a secure context
        }
      }}
    >
      {t('osmtype.copy_short_id')} ({shortId})
    </Link>
  );
};

const OsmTypeTooltip = ({ shortId }: { shortId: string }) => {
  const osmId = getApiId(shortId);
  const urlOsmId = getUrlOsmId(osmId);
  const isNew = osmId.id < 0;

  return (
    <Stack
      sx={{
        gap: 0.5,
        maxWidth: 260,
      }}
    >
      <span>
        OSM {t(TYPE_LABEL[osmId.type])}
        <br />
        {t(TYPE_DESCRIPTION[osmId.type])}
      </span>
      {!isNew && <CopyShortId shortId={getShortId(osmId)} />}
      {isNew ? (
        <span>Local ID: {urlOsmId}</span>
      ) : (
        <Link
          href={`${OSM_WEBSITE}/${urlOsmId}`}
          target="_blank"
          rel="noopener noreferrer"
          color="inherit"
          underline="always"
          onClick={(event) => event.stopPropagation()}
        >
          {urlOsmId}
        </Link>
      )}
    </Stack>
  );
};

type Props = {
  shortId: string;
};

export const OsmTypeLabel = ({ shortId }: Props) => {
  const { type } = getApiId(shortId);
  const labelId = TYPE_LABEL[type];
  if (!labelId) return null;

  return (
    <Tooltip title={<OsmTypeTooltip shortId={shortId} />} arrow>
      <Typography
        variant="caption"
        component="span"
        sx={{
          color: 'text.secondary',
          whiteSpace: 'nowrap',
        }}
      >
        {t(labelId)}
      </Typography>
    </Tooltip>
  );
};
