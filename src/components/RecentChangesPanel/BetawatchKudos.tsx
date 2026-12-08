import styled from '@emotion/styled';
import {
  Collapse,
  IconButton,
  Popover,
  Tooltip,
  Typography,
} from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import React, { useState } from 'react';
import { Translation, t } from '../../services/intl';
import { tint } from '../utils/panelUi';

const Content = styled.div`
  color: ${({ theme }) => theme.palette.text.secondary};
  font-size: 13px;
  line-height: 1.5;

  a {
    color: inherit;
    font-weight: 700;
  }
`;

const Card = styled(Content)`
  padding: 12px 16px;
  border-radius: 12px;
  background: ${({ theme }) => tint(theme, 0.03)};
  text-align: center;
`;

const Climber = styled.button`
  all: unset;
  cursor: pointer;
  display: inline-block;
  margin-left: 4px;
  transition: transform 0.3s ease;

  &:hover {
    transform: translateY(-3px) rotate(-8deg);
  }
`;

const KudosText = ({ forceOpen }: { forceOpen?: boolean }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Translation id="recent_changes.kudos" />
      <Climber
        type="button"
        aria-label="elnappo"
        onClick={() => setOpen((value) => !value)}
      >
        🧗
      </Climber>
      <Collapse in={open || forceOpen}>
        <Typography variant="body2" sx={{ mt: 1, fontWeight: 600 }}>
          {t('recent_changes.kudos_easter_egg')}
        </Typography>
      </Collapse>
    </>
  );
};

export const BetawatchKudos = () => (
  <Card>
    <KudosText forceOpen />
  </Card>
);

export const BetawatchInfoButton = () => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  return (
    <>
      <Tooltip title={t('recent_changes.about')}>
        <IconButton
          size="small"
          aria-label={t('recent_changes.about')}
          onClick={(e) => setAnchorEl(e.currentTarget)}
          sx={{ color: 'text.secondary' }}
        >
          <InfoOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Popover
        open={!!anchorEl}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{
          paper: { sx: { maxWidth: 320, p: 1.75, borderRadius: 3 } },
        }}
      >
        <Content>
          <KudosText />
        </Content>
      </Popover>
    </>
  );
};
