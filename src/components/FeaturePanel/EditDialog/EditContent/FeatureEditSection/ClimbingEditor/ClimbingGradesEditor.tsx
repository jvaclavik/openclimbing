import { extractClimbingGradeFromTagName } from '../../../../../../services/tagging/climbing/routeGrade';
import { GradeSelect } from '../GradeSelect';
import React from 'react';
import { useUserSettingsContext } from '../../../../../utils/userSettings/UserSettingsContext';
import { useCurrentItem } from '../../../context/EditContext';
import { useMultiEdit } from '../../../context/useMultiEdit';
import { GradeSystemSelect } from '../../../../Climbing/GradeSystemSelect';
import { Box, Stack, Typography } from '@mui/material';
import { t } from '../../../../../../services/intl';
import { isClimbingRoute } from '../../../../../../utils';
import {
  DEFAULT_GRADE_SYSTEM,
  GradeSystem,
} from '../../../../../../services/tagging/climbing/gradeSystems';
import { moveMisfiledGrade } from '../../../../../../services/tagging/climbing/moveMisfiledGrade';

export const ClimbingGradesEditor = () => {
  const { tags } = useCurrentItem();
  const { isMulti, targets } = useMultiEdit();
  const { gradeSystem } = useUserSettingsContext();

  const key = `climbing:grade:${gradeSystem}`;
  const climbingGradeSystem = extractClimbingGradeFromTagName(key);
  const isRoute =
    isClimbingRoute(tags) ||
    (isMulti && targets.some((item) => isClimbingRoute(item.tags)));

  if (!isRoute) {
    return null;
  }

  const handleGradeSystemChange = (newSystem: GradeSystem | undefined) => {
    targets.forEach((item) =>
      item.setTagsEntries((prev) =>
        moveMisfiledGrade(prev, gradeSystem, newSystem ?? DEFAULT_GRADE_SYSTEM),
      ),
    );
  };

  return (
    <Box
      sx={{
        mb: 2,
      }}
    >
      <Typography
        sx={{
          mb: 1,
        }}
      >
        {t('tags.climbing_grade')}
      </Typography>
      <Stack
        direction="row"
        sx={{
          gap: 1,
          alignItems: 'center',
        }}
      >
        <Box
          sx={{
            flex: '1',
          }}
        >
          <GradeSelect k={key} climbingGradeSystem={climbingGradeSystem} />
        </Box>
        <GradeSystemSelect
          orderByFeature
          showDefaultOnButton
          onGradeSystemChange={handleGradeSystemChange}
        />
      </Stack>
    </Box>
  );
};
