import React from 'react';
import { Box, IconButton, Tooltip } from '@mui/material';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import { OpeningHoursEditor } from './OpeningHoursEditor/OpeningHoursEditor';
import { TextFieldWithCharacterCount } from './helpers';
import { WikimediaCommonsGallery } from './WikimediaCommonsGallery';
import { DescriptionEditor, NameEditor } from './DescriptionEditor';
import { FeatureTags } from '../../../../../services/types';
import { t } from '../../../../../services/intl';
import { isUrlKey } from '../../../../../helpers/urlTags';
import { getTagErrorMessage } from '../../../../RecentChangesPanel/ProblemList';
import { useTagProblems } from '../../context/useTagProblems';
import { isWikimediaCommonsFileSlotKey } from '../../../Climbing/utils/photo';
import { mergeActiveMajorKeysAfterRemap } from './wikimediaCommonsGalleryModel';

type Data = {
  keys: string[];
  names: Record<string, string>;
};

type Props = {
  data: Data;
  tags: FeatureTags;
  activeMajorKeys: string[];
  setActiveMajorKeys: React.Dispatch<React.SetStateAction<string[]>>;
  focusTag: boolean | string;
  setTag: (k: string, v: string) => void;
  onRemoveUrl: (k: string) => void;
  getHelperText: (k: string) => string | undefined;
  isMulti?: boolean;
  mixed?: Record<string, string[]>;
};

const RemoveButton = ({ onClick }: { onClick: () => void }) => (
  <Tooltip title={t('editdialog.remove')}>
    <IconButton
      size="small"
      edge="end"
      aria-label={t('editdialog.remove')}
      onClick={onClick}
    >
      <DeleteOutlined fontSize="small" />
    </IconButton>
  </Tooltip>
);

export const MajorKeysFieldList: React.FC<Props> = ({
  data,
  tags,
  activeMajorKeys,
  setActiveMajorKeys,
  focusTag,
  setTag,
  onRemoveUrl,
  getHelperText,
  isMulti,
  mixed,
}) => {
  const problems = useTagProblems();

  const getInputElement = (k: string) => {
    if (!data.keys?.includes(k)) return null;

    const mixedValues =
      mixed && Object.prototype.hasOwnProperty.call(mixed, k)
        ? mixed[k]
        : undefined;
    const isMixed = !!isMulti && mixedValues !== undefined;
    const helperText =
      isMixed && mixedValues.length
        ? t('editdialog.multiple_values_list', {
            values: mixedValues.join(', '),
          })
        : getHelperText(k);

    if (!isMulti && k === 'opening_hours') {
      return <OpeningHoursEditor />;
    }

    if (!isMulti && k === 'name') {
      return (
        <NameEditor
          autoFocus={focusTag === k}
          helperText={getHelperText(k)}
          onEmpty={() =>
            setActiveMajorKeys((prev) => prev.filter((key) => key !== k))
          }
        />
      );
    }

    if (!isMulti && k === 'description') {
      return (
        <DescriptionEditor
          autoFocus={focusTag === k}
          helperText={getHelperText(k)}
          onEmpty={() =>
            setActiveMajorKeys((prev) => prev.filter((key) => key !== k))
          }
        />
      );
    }

    const errorText = getTagErrorMessage(problems, k);

    return (
      <TextFieldWithCharacterCount
        label={data.names[k]}
        k={k}
        autoFocus={focusTag === k}
        onChange={(e) => {
          setTag(e.target.name, e.target.value);
        }}
        value={isMixed ? '' : (tags[k] ?? '')}
        placeholder={isMixed ? t('editdialog.multiple_values') : undefined}
        helperText={helperText}
        error={!!errorText}
        errorText={errorText}
        multiline={k === 'name' ? false : undefined}
        endAdornment={
          isUrlKey(k) ? (
            <RemoveButton onClick={() => onRemoveUrl(k)} />
          ) : undefined
        }
      />
    );
  };

  const wikimediaFileKeys = activeMajorKeys.filter(
    isWikimediaCommonsFileSlotKey,
  );
  let wikimediaGalleryInserted = false;

  return (
    <>
      {activeMajorKeys.flatMap((k) => {
        if (isMulti && isWikimediaCommonsFileSlotKey(k)) return [];
        if (isWikimediaCommonsFileSlotKey(k)) {
          if (!wikimediaGalleryInserted && wikimediaFileKeys.length) {
            wikimediaGalleryInserted = true;
            return [
              <Box
                key="__wikimedia_commons_gallery__"
                sx={{
                  mb: 2,
                }}
              >
                <WikimediaCommonsGallery
                  fileKeys={wikimediaFileKeys}
                  onFileKeysChange={(next) =>
                    setActiveMajorKeys((prev) =>
                      mergeActiveMajorKeysAfterRemap(prev, next),
                    )
                  }
                />
              </Box>,
            ];
          }
          return [];
        }
        return [
          <Box
            key={k}
            sx={{
              mb: 2,
            }}
          >
            {getInputElement(k)}
          </Box>,
        ];
      })}
    </>
  );
};
