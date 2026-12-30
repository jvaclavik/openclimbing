import React, { useEffect } from 'react';
import styled from '@emotion/styled';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Button,
  Chip,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AddIcon from '@mui/icons-material/Add';
import AppsIcon from '@mui/icons-material/Apps';
import { majorKeys } from '../MajorKeysEditor';
import { isString } from '../../../../../helpers';
import { t, Translation } from '../../../../../../services/intl';
import { useEditDialogContext } from '../../../../helpers/EditDialogContext';
import { KeyInput } from './KeyInput';
import { ValueInput } from './ValueInput';
import { OptionsEditor } from '../OptionsEditor';
import { CommentField } from '../../CommentField';
import { DownloadEditButton } from '../../DownloadEditButton';
import {
  useCurrentItem,
  useExpandedSections,
} from '../../../context/EditContext';
import type { ChangeProblem } from '../../../../../../services/recent-changes/types';
import {
  ProblemBadge,
  ProblemList,
} from '../../../../../RecentChangesPanel/ProblemList';
import { useTagProblems } from '../../../context/useTagProblems';
import { useMultiEdit } from '../../../context/useMultiEdit';
import { CombinedTagsEditor } from './CombinedTagsEditor';

export const TAGS_EDITOR_ID = 'edit-dialog-tags-editor';

const Table = styled.table`
  width: calc(100% - 8px);
  margin-left: 8px;

  th {
    color: ${({ theme }) => theme.palette.text.secondary};
    text-align: left;
    font-weight: normal;
    vertical-align: center;
    font-size: 13px;
    width: 38.2%; // golden ratio
    max-width: 38.2%;
    text-overflow: ellipsis;
    overflow: hidden;
  }

  td {
    padding-left: 2px;
  }

  .MuiInputBase-root {
    font-size: 13px;
  }
`;

const TagsEditorInfo = () => (
  <tr>
    <td colSpan={2}>
      <Typography
        variant="body2"
        color="textSecondary"
        sx={{
          mt: 2,
        }}
      >
        <Translation id="editdialog.tags_editor_info" />
      </Typography>
    </td>
  </tr>
);

const AddButton = () => {
  const { setTagsEntries } = useCurrentItem();
  return (
    <tr>
      <td colSpan={2}>
        <Button
          variant="text"
          color="primary"
          disableElevation
          onClick={() => setTagsEntries((state) => [...state, ['', '']])}
          startIcon={<AddIcon />}
        >
          {t('editdialog.add_tag')}
        </Button>
      </td>
    </tr>
  );
};

type TagsEditorInnerProps = { problems: ChangeProblem[] };

const TagsEditorInner = ({ problems }: TagsEditorInnerProps) => {
  const { tagsEntries } = useCurrentItem();
  const { isMulti } = useMultiEdit();
  return (
    <Table>
      <tbody>
        {isMulti ? (
          <CombinedTagsEditor problems={problems} />
        ) : (
          tagsEntries.map((_, index) => (
            <tr key={index}>
              <th>
                <KeyInput index={index} />
              </th>
              <td>
                <ValueInput index={index} problems={problems} />
              </td>
            </tr>
          ))
        )}
        {isMulti ? null : <AddButton />}
        <TagsEditorInfo />
      </tbody>
    </Table>
  );
};

export const TagsEditor = () => {
  const { focusTag } = useEditDialogContext();
  const focusThisEditor = isString(focusTag) && !majorKeys.includes(focusTag);
  const { expanded, expand, toggleExpanded } = useExpandedSections('tags');
  const { tagsEntries } = useCurrentItem();
  const { isMulti, keys } = useMultiEdit();
  const problems = useTagProblems();
  const tagCount = isMulti ? keys.length : tagsEntries.length;

  useEffect(() => {
    if (focusThisEditor) expand();
  }, [focusThisEditor, expand]);

  return (
    <>
      <Divider />
      <Accordion // TODO replace Accordion with custom collapse component, it is not accordion anymore :)
        id={TAGS_EDITOR_ID}
        disableGutters
        elevation={0}
        square
        expanded={expanded}
        onChange={toggleExpanded}
        slotProps={{ transition: { timeout: 0 } }}
        sx={{
          '&.MuiAccordion-root:before': {
            opacity: 0,
          },
        }}
      >
        <AccordionSummary
          expandIcon={<ExpandMoreIcon />}
          aria-controls="panel1-content"
          id="panel1-header"
        >
          <Stack
            direction="row"
            spacing={1}
            sx={{
              alignItems: 'center',
            }}
          >
            <AppsIcon />
            <Typography variant="button">
              {t('editdialog.tags_editor')}
            </Typography>
            {tagCount ? (
              <Chip size="small" label={tagCount} variant="outlined" />
            ) : null}
            <ProblemBadge problems={problems} />
          </Stack>
        </AccordionSummary>
        <AccordionDetails>
          {problems.length > 0 && <ProblemList problems={problems} />}
          <TagsEditorInner problems={problems} />

          <OptionsEditor />

          <Divider sx={{ my: 1 }} />
          <Stack
            sx={{
              alignItems: 'flex-start',
            }}
          >
            <CommentField />
            <DownloadEditButton />
          </Stack>
        </AccordionDetails>
      </Accordion>
    </>
  );
};
