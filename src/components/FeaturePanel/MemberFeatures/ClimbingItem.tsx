import { Feature } from '../../../services/types';
import React from 'react';
import { useFeatureContext } from '../../utils/FeatureContext';
import { getOsmappLink } from '../../../services/helpers';
import Router from 'next/router';
import { isModifiedClick, useMobileMode } from '../../helpers';
import { ClimbingRouteTableRow } from '../Climbing/RouteList/ClimbingRouteTableRow';
import styled from '@emotion/styled';

const Container = styled.div`
  margin: 0px -12px;
`;

type Props = {
  feature: Feature;
  index: number;
  cragFeature: Feature;
  displayName?: string;
};

export const ClimbingItem = ({
  feature,
  index,
  cragFeature,
  displayName,
}: Props) => {
  const mobileMode = useMobileMode();
  const { setPreview } = useFeatureContext();

  if (!feature) {
    return null;
  }

  const handleHover = () => feature.center && setPreview(feature);

  const handleClickItem = (event) => {
    if (isModifiedClick(event)) return;
    event.preventDefault();
    event.stopPropagation();
    const cragFeatureLink = getOsmappLink(cragFeature);
    Router.push(`${cragFeatureLink}/climbing/route/${index}`);
  };

  return (
    <Container>
      <ClimbingRouteTableRow
        feature={feature}
        index={index}
        onClick={handleClickItem}
        onMouseEnter={mobileMode ? undefined : handleHover}
        onMouseLeave={() => setPreview(null)}
        isHoverHighlighted
        displayName={displayName}
      />
    </Container>
  );
};
