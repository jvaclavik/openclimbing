import React, { useState } from 'react';
import { Box, Button, Collapse, Stack, Typography, alpha } from '@mui/material';
import styled from '@emotion/styled';
import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { TickStyle } from '../types';
import { tickStyles } from '../../../../services/my-ticks/ticks';
import { t } from '../../../../services/intl';

type Method = 'lead' | 'partly_lead' | 'tr' | 'solo';
type YesNo = 'yes' | 'no';
/** How the climber got to the top, although not cleanly. */
type Top = 'free' | 'aid' | 'no';

export type Answers = {
  clean?: YesNo;
  noHandRest?: YesNo;
  top?: Top;
  allMoves?: YesNo;
  method?: Method;
  firstAttempt?: YesNo;
  beta?: YesNo;
  prePlaced?: YesNo;
};

const ANSWERS_ORDER: Array<keyof Answers> = [
  'clean',
  'noHandRest',
  'top',
  'allMoves',
  'method',
  'prePlaced',
  'firstAttempt',
  'beta',
];

export const resolveStyle = (a: Answers): TickStyle | null => {
  if (a.clean === 'no') {
    if (a.noHandRest === 'yes') return 'RK';
    if (a.noHandRest !== 'no') return null;
    if (a.top === 'free') return 'AF';
    if (a.top === 'aid') return 'RX';
    if (a.top !== 'no') return null;
    if (a.allMoves === 'yes') return 'PF';
    if (a.allMoves === 'no') return 'PJ';
    return null;
  }
  if (a.clean !== 'yes') return null;
  if (a.method === 'tr') return 'TR';
  if (a.method === 'partly_lead') return 'AL';
  if (a.method === 'solo') return 'FS';
  if (a.method !== 'lead') return null;
  if (!a.prePlaced) return null;
  if (a.firstAttempt === 'yes') {
    if (a.beta === 'no') return 'OS';
    if (a.beta === 'yes') return 'FL';
    return null;
  }
  if (a.firstAttempt === 'no') {
    return a.prePlaced === 'yes' ? 'PP' : 'RP';
  }
  return null;
};

const StepBox = styled(Box)(({ theme }: any) => ({
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: 8,
  padding: 12,
  background: alpha(theme.palette.primary.main, 0.04),
}));

type QuestionProps = {
  title: string;
  helper?: string;
  options: Array<{ label: string; onClick: () => void }>;
};

const Question = ({ title, helper, options }: QuestionProps) => (
  <Stack spacing={1}>
    <Typography variant="subtitle2">{title}</Typography>
    {helper && (
      <Typography
        variant="caption"
        sx={{
          color: 'text.secondary',
        }}
      >
        {helper}
      </Typography>
    )}
    <Stack spacing={0.75} sx={{ pt: 0.5 }}>
      {options.map((opt) => (
        <Button
          key={opt.label}
          variant="outlined"
          size="small"
          onClick={opt.onClick}
          sx={{
            justifyContent: 'flex-start',
            textTransform: 'none',
            textAlign: 'left',
          }}
        >
          {opt.label}
        </Button>
      ))}
    </Stack>
  </Stack>
);

type ResultProps = {
  style: TickStyle;
  onApply: () => void;
  onBack: () => void;
  onReset: () => void;
};

const Result = ({ style, onApply, onBack, onReset }: ResultProps) => {
  const styleConfig = tickStyles.find((s) => s.key === style);
  return (
    <Stack spacing={1}>
      <Stack
        direction="row"
        spacing={1}
        sx={{
          alignItems: 'center',
        }}
      >
        <CheckCircleIcon fontSize="small" color="success" />
        <Typography variant="subtitle2">
          {t('tick.wizard.result_label')}
        </Typography>
        <Typography
          variant="subtitle2"
          sx={{
            fontWeight: 700,
          }}
        >
          {styleConfig?.name}
        </Typography>
      </Stack>
      {styleConfig?.description && (
        <Typography
          variant="body2"
          sx={{
            color: 'text.secondary',
          }}
        >
          {styleConfig.description}
        </Typography>
      )}
      <Stack direction="row" spacing={1} sx={{ pt: 1 }}>
        <Button
          variant="contained"
          size="small"
          onClick={onApply}
          startIcon={<CheckCircleIcon />}
        >
          {t('tick.wizard.apply')}
        </Button>
        <Button
          size="small"
          color="inherit"
          onClick={onBack}
          startIcon={<ArrowBackIcon />}
        >
          {t('tick.wizard.back')}
        </Button>
        <Button
          size="small"
          color="inherit"
          onClick={onReset}
          startIcon={<RestartAltIcon />}
        >
          {t('tick.wizard.start_over')}
        </Button>
      </Stack>
    </Stack>
  );
};

type NextQuestionProps = {
  answers: Answers;
  setAnswers: (answers: Answers) => void;
};

const NextQuestion = ({ answers, setAnswers }: NextQuestionProps) => {
  if (!answers.clean) {
    return (
      <Question
        title={t('tick.wizard.q_clean')}
        helper={t('tick.wizard.q_clean_helper')}
        options={[
          {
            label: t('tick.wizard.a_clean_yes'),
            onClick: () => setAnswers({ clean: 'yes' }),
          },
          {
            label: t('tick.wizard.a_clean_no'),
            onClick: () => setAnswers({ clean: 'no' }),
          },
        ]}
      />
    );
  }
  if (answers.clean === 'no' && !answers.noHandRest) {
    return (
      <Question
        title={t('tick.wizard.q_nohand')}
        helper={t('tick.wizard.q_nohand_helper')}
        options={[
          {
            label: t('tick.wizard.a_nohand_yes'),
            onClick: () => setAnswers({ ...answers, noHandRest: 'yes' }),
          },
          {
            label: t('tick.wizard.a_nohand_no'),
            onClick: () => setAnswers({ ...answers, noHandRest: 'no' }),
          },
        ]}
      />
    );
  }
  if (answers.clean === 'no' && !answers.top) {
    return (
      <Question
        title={t('tick.wizard.q_top')}
        helper={t('tick.wizard.q_top_helper')}
        options={[
          {
            label: t('tick.wizard.a_top_free'),
            onClick: () => setAnswers({ ...answers, top: 'free' }),
          },
          {
            label: t('tick.wizard.a_top_aid'),
            onClick: () => setAnswers({ ...answers, top: 'aid' }),
          },
          {
            label: t('tick.wizard.a_top_no'),
            onClick: () => setAnswers({ ...answers, top: 'no' }),
          },
        ]}
      />
    );
  }
  if (answers.clean === 'no' && answers.top === 'no') {
    return (
      <Question
        title={t('tick.wizard.q_all_moves')}
        helper={t('tick.wizard.q_all_moves_helper')}
        options={[
          {
            label: t('tick.wizard.a_all_moves_yes'),
            onClick: () => setAnswers({ ...answers, allMoves: 'yes' }),
          },
          {
            label: t('tick.wizard.a_all_moves_no'),
            onClick: () => setAnswers({ ...answers, allMoves: 'no' }),
          },
        ]}
      />
    );
  }
  if (!answers.method) {
    return (
      <Question
        title={t('tick.wizard.q_method')}
        options={[
          {
            label: t('tick.wizard.a_method_lead'),
            onClick: () => setAnswers({ ...answers, method: 'lead' }),
          },
          {
            label: t('tick.wizard.a_method_partly_lead'),
            onClick: () => setAnswers({ ...answers, method: 'partly_lead' }),
          },
          {
            label: t('tick.wizard.a_method_tr'),
            onClick: () => setAnswers({ ...answers, method: 'tr' }),
          },
          {
            label: t('tick.wizard.a_method_solo'),
            onClick: () => setAnswers({ ...answers, method: 'solo' }),
          },
        ]}
      />
    );
  }
  if (!answers.prePlaced) {
    return (
      <Question
        title={t('tick.wizard.q_preplaced')}
        helper={t('tick.wizard.q_preplaced_helper')}
        options={[
          {
            label: t('tick.wizard.a_preplaced_no'),
            onClick: () => setAnswers({ ...answers, prePlaced: 'no' }),
          },
          {
            label: t('tick.wizard.a_preplaced_yes'),
            onClick: () => setAnswers({ ...answers, prePlaced: 'yes' }),
          },
        ]}
      />
    );
  }
  if (!answers.firstAttempt) {
    return (
      <Question
        title={t('tick.wizard.q_first_attempt')}
        options={[
          {
            label: t('tick.wizard.a_first_attempt_yes'),
            onClick: () => setAnswers({ ...answers, firstAttempt: 'yes' }),
          },
          {
            label: t('tick.wizard.a_first_attempt_no'),
            onClick: () => setAnswers({ ...answers, firstAttempt: 'no' }),
          },
        ]}
      />
    );
  }
  if (answers.firstAttempt === 'yes' && !answers.beta) {
    return (
      <Question
        title={t('tick.wizard.q_beta')}
        helper={t('tick.wizard.q_beta_helper')}
        options={[
          {
            label: t('tick.wizard.a_beta_no'),
            onClick: () => setAnswers({ ...answers, beta: 'no' }),
          },
          {
            label: t('tick.wizard.a_beta_yes'),
            onClick: () => setAnswers({ ...answers, beta: 'yes' }),
          },
        ]}
      />
    );
  }
  return null;
};

type WizardProps = {
  onSelect: (style: TickStyle) => void;
};

export const TickStyleWizard = ({ onSelect }: WizardProps) => {
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});

  const reset = () => setAnswers({});

  const goBack = () => {
    const last = [...ANSWERS_ORDER].reverse().find((key) => answers[key]);
    if (last) {
      setAnswers({ ...answers, [last]: undefined });
    }
  };

  const finalStyle = resolveStyle(answers);
  const hasAnyAnswer = Object.values(answers).some(Boolean);

  const handleApply = () => {
    if (!finalStyle) return;
    onSelect(finalStyle);
    setOpen(false);
    reset();
  };

  return (
    <Box>
      <Button
        variant="text"
        size="small"
        color="primary"
        startIcon={<HelpOutlinedIcon />}
        onClick={() => {
          if (open) reset();
          setOpen((v) => !v);
        }}
        sx={{ textTransform: 'none', alignSelf: 'flex-start', px: 0.5 }}
      >
        {open ? t('tick.wizard.close') : t('tick.wizard.toggle')}
      </Button>

      <Collapse in={open} timeout="auto" unmountOnExit>
        <StepBox sx={{ mt: 1 }}>
          <Stack spacing={1.5}>
            {finalStyle ? (
              <Result
                style={finalStyle}
                onApply={handleApply}
                onBack={goBack}
                onReset={reset}
              />
            ) : (
              <NextQuestion answers={answers} setAnswers={setAnswers} />
            )}
            {hasAnyAnswer && !finalStyle && (
              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  color="inherit"
                  onClick={goBack}
                  startIcon={<ArrowBackIcon />}
                >
                  {t('tick.wizard.back')}
                </Button>
                <Button
                  size="small"
                  color="inherit"
                  onClick={reset}
                  startIcon={<RestartAltIcon />}
                >
                  {t('tick.wizard.start_over')}
                </Button>
              </Stack>
            )}
          </Stack>
        </StepBox>
      </Collapse>
    </Box>
  );
};
