import React, { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import { t, tPlural } from '../../../../services/intl';
import { getShortId } from '../../../../services/helpers';
import { tickStyles } from '../../../../services/my-ticks/ticks';
import { getTickDefaultsForToday } from '../../../../services/my-ticks/tickDefaultsForToday';
import {
  collectPartnerSuggestionsFromTicks,
  PARTNERS_PAIRING_KEY,
  setPartnersOnPairing,
} from '../../../../services/my-ticks/tickPairing';
import {
  applyDateInputToTickTimestamp,
  clampDateInputYyyyMmDd,
  isClimbCalendarDateAfterToday,
  tickTimestampToDateInputValue,
  todayDateInputMax,
} from '../../../../services/my-ticks/tickTimestampInput';
import { getDifficulties } from '../../../../services/tagging/climbing/routeGrade';
import { useOsmAuthContext } from '../../../utils/OsmAuthContext';
import { useSnackbar } from '../../../utils/SnackbarContext';
import { useTicksContext } from '../../../utils/TicksContext';
import { useUserSettingsContext } from '../../../utils/userSettings/UserSettingsContext';
import { ConvertedRouteDifficultyBadge } from '../ConvertedRouteDifficultyBadge';
import { PartnersTextField } from '../PartnersTextField';
import { TickStyle } from '../types';
import { MultipitchPitch } from '../utils/multipitch';
import {
  buildPitchTicks,
  getPitchStyles,
  LEAD_PRESETS,
  LeadPreset,
} from '../utils/multipitchTicks';

type Props = {
  name: string;
  pitches: MultipitchPitch[];
};

const useLeadStyle = (): TickStyle => {
  const { userSettings } = useUserSettingsContext();
  return userSettings['climbing.defaultClimbingStyle'] ?? 'OS';
};

const PitchStyleRow = ({
  pitch,
  style,
  onChange,
}: {
  pitch: MultipitchPitch;
  style: TickStyle;
  onChange: (style: TickStyle) => void;
}) => (
  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
    <Typography variant="body2" sx={{ fontWeight: 700, minWidth: 28 }}>
      L{pitch.pitch}
    </Typography>
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <ConvertedRouteDifficultyBadge
        routeDifficulties={getDifficulties(pitch.feature.tags)}
      />
    </Box>
    <Select
      size="small"
      value={style ?? ''}
      onChange={(e) => onChange((e.target.value || null) as TickStyle)}
      sx={{ minWidth: 150 }}
      displayEmpty
    >
      {tickStyles.map((tickStyle) => (
        <MenuItem key={tickStyle.key ?? 'none'} value={tickStyle.key ?? ''}>
          {tickStyle.name}
        </MenuItem>
      ))}
    </Select>
  </Stack>
);

const TickMultipitchDialog = ({
  name,
  pitches,
  onClose,
}: Props & { onClose: () => void }) => {
  const { bulkAddTicks, ticks } = useTicksContext();
  const { userSettings } = useUserSettingsContext();
  const { showToast } = useSnackbar();
  const leadStyle = useLeadStyle();
  const remembered = getTickDefaultsForToday(userSettings);

  const [timestamp, setTimestamp] = useState(
    () => remembered?.timestamp ?? new Date().toISOString(),
  );
  const [pairing, setPairing] = useState<Record<string, string> | null>(
    () => remembered?.pairing ?? null,
  );
  const [preset, setPreset] = useState<LeadPreset>('lead_all');
  const [styles, setStyles] = useState<TickStyle[]>(() =>
    getPitchStyles(pitches.length, 'lead_all', leadStyle),
  );
  const [loading, setLoading] = useState(false);

  const partnerSuggestions = useMemo(
    () => collectPartnerSuggestionsFromTicks(ticks ?? []),
    [ticks],
  );

  const maxDay = todayDateInputMax();
  const setDateValue = (yyyyMmDd: string) => {
    const clamped = clampDateInputYyyyMmDd(yyyyMmDd, maxDay);
    setTimestamp((prev) => applyDateInputToTickTimestamp(prev, clamped));
  };

  const choosePreset = (next: LeadPreset) => {
    setPreset(next);
    setStyles(getPitchStyles(pitches.length, next, leadStyle));
  };

  const handleSave = async () => {
    if (isClimbCalendarDateAfterToday(timestamp)) {
      showToast(t('tick.date_future_error'), 'error');
      return;
    }
    setLoading(true);
    try {
      const shortIds = pitches.map(({ feature }) =>
        getShortId(feature.osmMeta),
      );
      await bulkAddTicks(buildPitchTicks(shortIds, styles, timestamp, pairing));
      showToast(tPlural('multipitch.ticks_added', pitches.length), 'success');
      onClose();
    } catch (e) {
      showToast(`${t('error')}: ${e}`, 'error');
      setLoading(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{ paper: { sx: { borderRadius: 2 } } }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        {t('multipitch.tick_whole_route')}
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 0.5, fontWeight: 400 }}
        >
          {name}
        </Typography>
      </DialogTitle>

      <DialogContent dividers sx={{ pt: 2, px: 3 }}>
        <Stack spacing={2.5}>
          <TextField
            label={t('tick.date_label')}
            type="date"
            size="small"
            fullWidth
            value={tickTimestampToDateInputValue(timestamp)}
            onChange={(e) => setDateValue(e.target.value)}
            slotProps={{
              htmlInput: { max: maxDay },
              inputLabel: { shrink: true },
            }}
          />

          <PartnersTextField
            label={t('tick.partners_label')}
            helperText={t('tick.partners_helper')}
            placeholder={t('tick.partners_placeholder')}
            value={pairing?.[PARTNERS_PAIRING_KEY] ?? ''}
            onChange={(partners) =>
              setPairing((prev) => setPartnersOnPairing(prev, partners))
            }
            suggestions={partnerSuggestions}
          />

          <Box>
            <Typography variant="subtitle2">
              {t('multipitch.leads_label')}
            </Typography>
            <RadioGroup
              value={preset}
              onChange={(e) => choosePreset(e.target.value as LeadPreset)}
            >
              {LEAD_PRESETS.map((value) => (
                <FormControlLabel
                  key={value}
                  value={value}
                  control={<Radio size="small" />}
                  label={t(`multipitch.leads_${value}`)}
                />
              ))}
            </RadioGroup>
          </Box>

          <Stack spacing={1}>
            {pitches.map((pitch, index) => (
              <PitchStyleRow
                key={getShortId(pitch.feature.osmMeta)}
                pitch={pitch}
                style={styles[index]}
                onChange={(style) =>
                  setStyles((prev) =>
                    prev.map((value, i) => (i === index ? style : value)),
                  )
                }
              />
            ))}
            <Typography variant="caption" color="text.secondary">
              {t('multipitch.leads_hint')}
            </Typography>
          </Stack>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        <Button onClick={onClose} color="inherit" disabled={loading}>
          {t('editdialog.cancel_button')}
        </Button>
        <Button variant="contained" onClick={handleSave} loading={loading}>
          {tPlural('multipitch.tick_save', pitches.length)}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

/**
 * Ticks every pitch of a multi-pitch route at once. The wrapper stops click
 * and key events, because React lets them bubble from the dialog (a portal)
 * to the route list rows and group headers this button sits in.
 */
export const TickMultipitchButton = ({ name, pitches }: Props) => {
  const { loggedIn } = useOsmAuthContext();
  const { showToast } = useSnackbar();
  const [open, setOpen] = useState(false);

  return (
    <span
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      role="presentation"
    >
      <Button
        size="small"
        variant="text"
        color="secondary"
        startIcon={<CheckIcon />}
        onClick={() => {
          if (!loggedIn) {
            showToast(t('tick.login_required_to_add'), 'warning');
            return;
          }
          setOpen(true);
        }}
      >
        {t('multipitch.tick_whole_route')}
      </Button>
      {open && (
        <TickMultipitchDialog
          name={name}
          pitches={pitches}
          onClose={() => setOpen(false)}
        />
      )}
    </span>
  );
};
