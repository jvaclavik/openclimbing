import { Chip, CircularProgress, Stack, Tooltip } from '@mui/material';
import { forwardRef, MouseEventHandler, ReactNode } from 'react';

type Props = {
  icon: React.FC<{ fontSize: 'small' }>;
  label: string;
  suffix?: ReactNode;
  onClick?: MouseEventHandler<HTMLElement>;
  loading?: boolean;
  /** Renders a link – it works even before hydration, then onClick takes over. */
  href?: string;
};

export const QuickActionButton = forwardRef<HTMLButtonElement, Props>(
  ({ icon: Icon, label, suffix, onClick, loading, href }, ref) => (
    <Tooltip title={label} enterDelay={400}>
      <Chip
        ref={ref}
        {...(href
          ? {
              component: 'a' as const,
              href,
              clickable: true,
              sx: { textDecoration: 'none !important' },
            }
          : { component: 'button' as const })}
        aria-label={label}
        label={
          suffix ? (
            <Stack
              direction="row"
              sx={{
                alignItems: 'center',
                gap: 0.5,
              }}
            >
              <span>{label}</span>
              {suffix}
            </Stack>
          ) : (
            label
          )
        }
        icon={
          loading ? (
            <CircularProgress size={14} color="inherit" />
          ) : (
            <Icon fontSize="small" />
          )
        }
        onClick={onClick}
        disabled={loading}
      />
    </Tooltip>
  ),
);
QuickActionButton.displayName = 'QuickActionButton';
