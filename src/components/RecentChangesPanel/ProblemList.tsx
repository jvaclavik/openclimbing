import { Alert, Button, Stack, Tooltip, Typography } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import React from 'react';
import { t, tPlural } from '../../services/intl';
import type { TranslationId } from '../../services/types';
import type { ChangeProblem } from '../../services/recent-changes/types';

export const problemMessage = (problem: ChangeProblem) =>
  t(`recent_changes.problem.${problem.id}` as TranslationId, {
    key: problem.key ?? '',
    value: problem.value ?? '',
  });

/** Message for the input of the given tag, warnings are only listed. */
export const getTagErrorMessage = (problems: ChangeProblem[], key: string) => {
  const error = problems.find(
    (problem) => problem.key === key && problem.severity === 'error',
  );
  return error ? problemMessage(error) : undefined;
};

const countBySeverity = (problems: ChangeProblem[]) => ({
  errors: problems.filter((p) => p.severity === 'error').length,
  warnings: problems.filter((p) => p.severity === 'warning').length,
});

type ProblemsProps = { problems: ChangeProblem[] };

export const ProblemMessages = ({ problems }: ProblemsProps) => (
  <Stack component="ul" sx={{ m: 0, pl: 2 }}>
    {problems.map((problem) => (
      <li key={`${problem.id}-${problem.key}`}>{problemMessage(problem)}</li>
    ))}
  </Stack>
);

type ProblemTooltipProps = {
  problems: ChangeProblem[];
  children: React.ReactElement;
};

export const ProblemTooltip = ({ problems, children }: ProblemTooltipProps) => (
  <Tooltip title={<ProblemMessages problems={problems} />}>{children}</Tooltip>
);

export const problemsCountLabel = (problems: ChangeProblem[]) => {
  const { errors, warnings } = countBySeverity(problems);
  return [
    errors ? tPlural('recent_changes.problems_count', errors) : null,
    warnings ? tPlural('recent_changes.warnings_count', warnings) : null,
  ]
    .filter(Boolean)
    .join(' · ');
};

export const ProblemBadge = ({ problems }: ProblemsProps) => {
  const { errors, warnings } = countBySeverity(problems);
  if (!errors && !warnings) return null;
  const isError = errors > 0;
  return (
    <ProblemTooltip problems={problems}>
      <Stack
        component="span"
        direction="row"
        spacing={0.25}
        sx={{
          alignItems: 'center',
          flexShrink: 0,
          color: isError ? 'error.main' : 'warning.main',
          fontSize: 13,
          fontWeight: 700,
          lineHeight: 1,
        }}
      >
        {isError ? (
          <ErrorOutlineIcon sx={{ fontSize: 16 }} />
        ) : (
          <WarningAmberIcon sx={{ fontSize: 16 }} />
        )}
        <span>{isError ? errors : warnings}</span>
      </Stack>
    </ProblemTooltip>
  );
};

type Props = {
  problems: ChangeProblem[];
  onEdit?: (tag?: string) => void;
};

export const ProblemList = ({ problems, onEdit }: Props) => {
  const { errors } = countBySeverity(problems);
  return (
    <Alert
      severity={errors ? 'error' : 'warning'}
      variant="outlined"
      sx={{ py: 0, '& .MuiAlert-message': { width: '100%' } }}
      action={
        onEdit && (
          <Button
            color="inherit"
            size="small"
            startIcon={<EditIcon fontSize="small" />}
            onClick={() => onEdit(problems.find(({ key }) => key)?.key)}
            sx={{ textTransform: 'none', fontWeight: 700, mt: 0.5 }}
          >
            {t('recent_changes.edit_in_openclimbing')}
          </Button>
        )
      }
    >
      <Typography variant="body2" sx={{ fontWeight: 700 }}>
        {problemsCountLabel(problems)}
      </Typography>
      <Stack component="ul" sx={{ m: 0, pl: 2.25 }}>
        {problems.map((problem) => (
          <Typography
            component="li"
            variant="body2"
            key={`${problem.id}-${problem.key}`}
            sx={{
              color:
                problem.severity === 'error' ? 'error.main' : 'text.secondary',
            }}
          >
            {problemMessage(problem)}
          </Typography>
        ))}
      </Stack>
    </Alert>
  );
};
