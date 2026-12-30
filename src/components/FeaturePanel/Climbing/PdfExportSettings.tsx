import SettingsIcon from '@mui/icons-material/Settings';
import {
  Checkbox,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Tooltip,
} from '@mui/material';
import React, { useState } from 'react';
import { t } from '../../../services/intl';
import { useUserSettingsContext } from '../../utils/userSettings/UserSettingsContext';
import { GradeSystemSelect } from './GradeSystemSelect';

/** What the user chose to print, except for the grades (a user setting). */
export type PdfOptions = {
  map: boolean;
  parking: boolean;
  description: boolean;
  links: boolean;
  routesCount: boolean;
  histogram: boolean;
  protection: boolean;
  ticks: boolean;
};

export const DEFAULT_PDF_OPTIONS: PdfOptions = {
  map: true,
  parking: true,
  description: true,
  links: true,
  routesCount: true,
  histogram: false,
  protection: true,
  ticks: false,
};

const SettingsCheckbox = ({
  label,
  checked,
  onClick,
  disabled,
}: {
  label: string;
  checked: boolean;
  onClick: () => void;
  disabled?: boolean;
}) => (
  <MenuItem onClick={onClick} disabled={disabled}>
    <ListItemIcon>
      <Checkbox edge="start" checked={checked} tabIndex={-1} />
    </ListItemIcon>
    <ListItemText primary={label} />
  </MenuItem>
);

type Props = {
  options: PdfOptions;
  toggle: (key: keyof PdfOptions) => void;
};

export const PdfExportSettings = ({ options, toggle }: Props) => {
  const { userSettings, setUserSetting } = useUserSettingsContext();
  const gradesVisible = userSettings['climbing.isGradesOnPhotosVisible'];
  const [settingsAnchor, setSettingsAnchor] = useState<HTMLElement | null>(
    null,
  );

  return (
    <>
      <Tooltip title={t('climbingpanel.pdf_export_settings')}>
        <IconButton
          color="primary"
          onClick={(e) => setSettingsAnchor(e.currentTarget)}
        >
          <SettingsIcon />
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={settingsAnchor}
        open={Boolean(settingsAnchor)}
        onClose={() => setSettingsAnchor(null)}
      >
        <SettingsCheckbox
          label={t('climbingpanel.pdf_export_show_map')}
          checked={options.map}
          onClick={() => toggle('map')}
        />
        <SettingsCheckbox
          label={t('climbingpanel.pdf_export_show_parking')}
          checked={options.parking}
          onClick={() => toggle('parking')}
          disabled={!options.map}
        />
        <SettingsCheckbox
          label={t('climbingpanel.pdf_export_show_description')}
          checked={options.description}
          onClick={() => toggle('description')}
        />
        <SettingsCheckbox
          label={t('climbingpanel.pdf_export_show_links')}
          checked={options.links}
          onClick={() => toggle('links')}
        />
        <SettingsCheckbox
          label={t('climbingpanel.pdf_export_show_routes_count')}
          checked={options.routesCount}
          onClick={() => toggle('routesCount')}
        />
        <SettingsCheckbox
          label={t('climbingpanel.pdf_export_show_histogram')}
          checked={options.histogram}
          onClick={() => toggle('histogram')}
        />
        <SettingsCheckbox
          label={t('climbingpanel.pdf_export_show_protection')}
          checked={options.protection}
          onClick={() => toggle('protection')}
        />
        <SettingsCheckbox
          label={t('climbingpanel.pdf_export_show_ticks')}
          checked={options.ticks}
          onClick={() => toggle('ticks')}
        />
        <SettingsCheckbox
          label={t('climbingpanel.pdf_export_show_grades')}
          checked={!!gradesVisible}
          onClick={() =>
            setUserSetting('climbing.isGradesOnPhotosVisible', !gradesVisible)
          }
        />
        <MenuItem disableRipple sx={{ cursor: 'default', gap: 1 }}>
          <ListItemText primary={t('user_settings.default_grade_system')} />
          <GradeSystemSelect orderByFeature />
        </MenuItem>
      </Menu>
    </>
  );
};
