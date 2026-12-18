import styled from '@emotion/styled';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Chip,
  Divider,
  List,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import React, { useEffect } from 'react';
import { t } from '../../../../../../services/intl';
import { FeatureTags, LonLat } from '../../../../../../services/types';
import { isClimbingCragOrArea } from '../../../../../../utils';
import { useMobileMode } from '../../../../../helpers';
import { DragHandler } from '../../../../../utils/DragHandler';
import { useFeatureContext } from '../../../../../utils/FeatureContext';
import { useDragItems } from '../../../../../utils/useDragItems';
import { CragIcon } from '../../../../Climbing/CragIcon';
import { moveElementToIndex } from '../../../../Climbing/utils/array';
import {
  useCurrentItem,
  useEditContext,
  useExpandedSections,
} from '../../../context/EditContext';
import { getNewNodeItem } from '../../../context/itemsHelpers';
import { EditDataItem, Member, Members } from '../../../context/types';
import { findInItems } from '../../../context/utils';
import { FeatureRow, FeatureRowMenuAction } from '../../FeatureRow';
import {
  useHandleItemClick,
  useHandleOpenAllMembers,
} from '../../useHandleItemClick';
import { AddMemberForm } from '../AddMemberForm';
import {
  AddRelatedPlaceButton,
  RelatedPlacePreset,
} from '../AddRelatedPlaceButton';
import { ConvertNodeToRelation, isConvertible } from '../ConvertNodeToRelation';
import { EditTabDropZone } from '../EditTabDropZone';
import { OpenAllButton } from '../helpers';
import { getMemberTags, toMemberDraft } from '../memberDrafts';
import { useLinkEditItem } from '../useLinkEditItem';

const MemberRow = styled.div`
  display: flex;
  align-items: stretch;
  width: 100%;
`;

const MemberRowMain = styled.div`
  flex: 1;
  min-width: 0;
`;

const NO_MEMBERS: Member[] = [];

const NUDGE = 0.00005;

const memberInsertLabels = (climbing: string | undefined) => {
  if (climbing === 'crag') {
    return {
      above: t('editdialog.members.add_climbing_route_above'),
      below: t('editdialog.members.add_climbing_route_below'),
    };
  }
  if (climbing === 'area') {
    return {
      above: t('editdialog.members.add_climbing_crag_above'),
      below: t('editdialog.members.add_climbing_crag_below'),
    };
  }
  return {
    above: t('editdialog.members.add_member_above'),
    below: t('editdialog.members.add_member_below'),
  };
};

const anchorLonLat = (
  members: Members,
  anchorIndex: number,
  items: EditDataItem[],
  fallback?: LonLat,
): LonLat | undefined => {
  const ordered = [
    members[anchorIndex],
    ...members.slice(0, anchorIndex).toReversed(),
    ...members.slice(anchorIndex + 1),
  ].filter((member) => member != null);
  for (const member of ordered) {
    const lonLat = findInItems(items, member.shortId)?.nodeLonLat;
    if (lonLat) return lonLat;
  }
  return fallback;
};

const nudgedLonLat = (
  lonLat: LonLat | undefined,
  steps: number,
): LonLat | undefined =>
  lonLat ? [lonLat[0] + NUDGE * steps, lonLat[1]] : undefined;

const SectionName = () => {
  const theme = useTheme();
  const { tags } = useCurrentItem();

  if (tags.climbing === 'area') {
    return (
      <Stack
        direction="row"
        sx={{
          gap: 1,
        }}
      >
        <CragIcon
          fill={theme.palette.text.primary}
          stroke={theme.palette.text.primary}
          height={24}
          width={24}
        />
        <Typography variant="button">
          {t('editdialog.climbing_crags')}
        </Typography>
      </Stack>
    );
  }

  if (tags.climbing === 'crag') {
    return (
      <Stack
        direction="row"
        sx={{
          gap: 1,
        }}
      >
        <ShowChartIcon />
        <Typography variant="button">
          {t('editdialog.climbing_routes')}
        </Typography>
      </Stack>
    );
  }
  return <Typography variant="button">{t('editdialog.members')}</Typography>;
};

const MembersInfoTooltip = () => {
  const isMobile = useMobileMode();
  const { tags } = useCurrentItem();
  if (isMobile || !tags.climbing) return null;

  return (
    <Tooltip title={t('editdialog.members_climbing_info')} arrow>
      <Box
        component="span"
        onClick={(e) => e.stopPropagation()}
        sx={{ display: 'inline-flex', cursor: 'help', color: 'text.secondary' }}
      >
        <InfoOutlinedIcon fontSize="small" />
      </Box>
    </Tooltip>
  );
};

const CustomAccordion = ({
  children,
  membersLength,
}: {
  children: React.ReactNode;
  membersLength: number | undefined;
}) => {
  const { tags } = useCurrentItem();
  const { current } = useEditContext();
  const { expanded, toggleExpanded, expand } = useExpandedSections('members');

  useEffect(() => {
    if (tags.climbing === 'crag') return;
    expand();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  return (
    <>
      <Divider />
      <Accordion // TODO replace Accordion with custom collapse component, it is not accordion anymore :)
        disableGutters
        elevation={0}
        square
        expanded={expanded}
        slotProps={{ transition: { timeout: 0 } }}
        sx={{
          bgcolor: 'transparent',
          '&.MuiAccordion-root:before': {
            opacity: 0,
          },
        }}
      >
        <AccordionSummary
          expandIcon={<ExpandMoreIcon />}
          onClick={toggleExpanded}
          sx={{
            '& .MuiAccordionSummary-expandIconWrapper': { ml: 1 },
          }}
        >
          <Stack
            direction="row"
            spacing={2}
            sx={{
              alignItems: 'center',
              width: '100%',
            }}
          >
            <SectionName />
            {membersLength ? (
              <Chip size="small" label={membersLength} variant="outlined" />
            ) : null}
            <Box sx={{ flex: 1 }} />
            <MembersInfoTooltip />
          </Stack>
        </AccordionSummary>
        <AccordionDetails sx={{ pt: 0 }}>{children}</AccordionDetails>
      </Accordion>
    </>
  );
};

type DraggableMemberItemProps = {
  member: Member;
  index: number;
  canReorder: boolean;
  selected: boolean;
  onRemove: () => void;
  menuActions: FeatureRowMenuAction[];
  handleClick: (event: React.MouseEvent, shortId: string) => Promise<void>;
  dragHandlers: {
    handleDragStart: (
      e: React.DragEvent<HTMLDivElement>,
      dragged: { id: number; content: Member },
    ) => void;
    handleDragOver: (e: React.DragEvent<HTMLDivElement>, index: number) => void;
    handleDragEnd: (e: React.DragEvent<HTMLDivElement>) => void;
  };
};

const DraggableMemberItem = ({
  member,
  index,
  canReorder,
  selected,
  onRemove,
  menuActions,
  handleClick,
  dragHandlers,
}: DraggableMemberItemProps) => {
  const row = (
    <FeatureRow
      shortId={member.shortId}
      originalLabel={member.originalLabel}
      previewTags={member.originalTags}
      role={member.role}
      selected={selected}
      onClick={(e: React.MouseEvent) => handleClick(e, member.shortId)}
      onRemove={onRemove}
      menuActions={menuActions}
    />
  );

  if (!canReorder) {
    return row;
  }

  return (
    <MemberRow onDragOver={(e) => dragHandlers.handleDragOver(e, index)}>
      <DragHandler
        onDragStart={(e) =>
          dragHandlers.handleDragStart(e, { id: index, content: member })
        }
        onDragOver={(e) => dragHandlers.handleDragOver(e, index)}
        onDragEnd={dragHandlers.handleDragEnd}
      />
      <MemberRowMain>{row}</MemberRowMain>
    </MemberRow>
  );
};

export const MembersEditor = () => {
  const { shortId, members, tags, setMembers, relationClickedLonLat } =
    useCurrentItem();
  const { selectedIds, items, addItem, setCurrent } = useEditContext();
  const { feature } = useFeatureContext();
  const orderedIds = members?.map((member) => member.shortId);
  const handleClick = useHandleItemClick(orderedIds);
  const convertible = isConvertible(shortId, tags);
  const handleOpenAll = useHandleOpenAllMembers();
  const { addAsMember } = useLinkEditItem();
  const { expand } = useExpandedSections('members');

  const {
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    HighlightedDropzone,
    ItemContainer,
    draggedItem,
  } = useDragItems<Member>({
    initialItems: members ?? NO_MEMBERS,
    moveItems: (oldIndex, newIndex) => {
      setMembers((prev) => moveElementToIndex(prev ?? [], oldIndex, newIndex));
    },
    direction: 'horizontal',
  });

  if (!members && !convertible) {
    return null;
  }

  const canReorder = (members?.length ?? 0) > 1;
  const insertLabels = memberInsertLabels(tags.climbing);

  const insertNewMember = (
    insertAt: number,
    anchorIndex: number,
    memberTags: FeatureTags = getMemberTags(tags),
    role = '',
  ) => {
    const list = members ?? NO_MEMBERS;
    const steps =
      list.filter((member) => member.shortId.includes('-')).length + 1;
    const { newItem, newMember } = toMemberDraft(
      getNewNodeItem(
        nudgedLonLat(
          anchorLonLat(
            list,
            anchorIndex,
            items,
            relationClickedLonLat ?? feature?.center,
          ),
          steps,
        ),
        memberTags,
      ),
    );
    addItem(newItem);
    setMembers((prev) => {
      const next = [...(prev ?? [])];
      next.splice(Math.max(0, Math.min(insertAt, next.length)), 0, {
        ...newMember,
        role,
      });
      return next;
    });
    return newMember.shortId;
  };

  // appended at the end and opened right away, so its location gets picked
  const addRelatedPlace = (preset: RelatedPlacePreset) => {
    const length = members?.length ?? 0;
    const newShortId = insertNewMember(
      length,
      length - 1,
      preset.tags,
      preset.role,
    );
    expand();
    setCurrent(newShortId);
  };

  const menuActionsFor = (index: number): FeatureRowMenuAction[] => [
    {
      key: 'above',
      label: insertLabels.above,
      icon: <ArrowUpwardIcon fontSize="small" />,
      onClick: () => insertNewMember(index, index),
    },
    {
      key: 'below',
      label: insertLabels.below,
      icon: <ArrowDownwardIcon fontSize="small" />,
      onClick: () => insertNewMember(index + 1, index),
    },
  ];

  return (
    <EditTabDropZone
      onDropShortId={async (droppedShortId) => {
        const added = await addAsMember(droppedShortId);
        if (added) expand();
      }}
    >
      <CustomAccordion membersLength={members?.length}>
        {!!members && (
          <List disablePadding>
            {members.map((member, index) => (
              <ItemContainer key={member.shortId}>
                {canReorder &&
                  draggedItem != null &&
                  draggedItem.id > index && (
                    <HighlightedDropzone index={index} />
                  )}
                <DraggableMemberItem
                  member={member}
                  index={index}
                  canReorder={canReorder}
                  selected={selectedIds.includes(member.shortId)}
                  handleClick={handleClick}
                  onRemove={() =>
                    setMembers((prev) =>
                      (prev ?? []).filter((m) => m.shortId !== member.shortId),
                    )
                  }
                  menuActions={menuActionsFor(index)}
                  dragHandlers={{
                    handleDragStart,
                    handleDragOver,
                    handleDragEnd,
                  }}
                />
                {canReorder &&
                  draggedItem != null &&
                  draggedItem.id <= index && (
                    <HighlightedDropzone index={index} activeAt={index + 1} />
                  )}
              </ItemContainer>
            ))}
          </List>
        )}

        <Stack
          direction="row"
          spacing={1}
          sx={{
            alignItems: 'flex-start',
            mt: 1,
            ml: 1,
          }}
        >
          {convertible ? <ConvertNodeToRelation /> : <AddMemberForm />}
          {!convertible && isClimbingCragOrArea(tags) && (
            <AddRelatedPlaceButton onAdd={addRelatedPlace} />
          )}

          <Box sx={{ ml: 'auto' }} />

          {handleOpenAll && <OpenAllButton onClick={handleOpenAll} />}
        </Stack>
      </CustomAccordion>
    </EditTabDropZone>
  );
};
