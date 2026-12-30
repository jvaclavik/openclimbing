import styled from '@emotion/styled';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import { IconButton, Tooltip } from '@mui/material';
import { useIsClient, useMobileMode } from '../../helpers';
import { useFeatureContext } from '../../utils/FeatureContext';
import {
  MAP_ATTRIBUTION_CLASS,
  MAP_LEGEND_CLASS,
} from '../../utils/mapChromeRegistry';
import { useMapStateContext } from '../../utils/MapStateContext';
import { usePersistedState } from '../../utils/usePersistedState';
import { AttributionLinks } from './AttributionLinks';
import { ClimbingLegend } from './ClimbingLegend';

const CHROME_PAD = 3;

const IconContainer = styled.div<{ $isVisible: boolean }>`
  width: ${({ $isVisible }) => ($isVisible ? '20px' : '0')};
  height: 20px;
  transition: width 0.15s ease-out;
  margin-left: -${CHROME_PAD}px;
  margin-right: ${CHROME_PAD}px;
`;

const StyledIconButton = styled(IconButton)`
  position: relative;
  top: -4px;
`;

const ChromePill = styled.div`
  pointer-events: all;
  border-radius: 6px;
  padding: 0 ${CHROME_PAD}px;
  color: rgba(0, 0, 0, 0.8);
  background-color: rgba(250, 250, 250, 0.5);
  backdrop-filter: blur(15px);
  -webkit-backdrop-filter: blur(15px);
`;

const FooterStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: flex-start;
`;

const Wrapper = styled.div`
  font-size: 12px;
  line-height: 1.25;
  color: rgba(0, 0, 0, 0.5);
  font-weight: 400;
  text-align: left;
  display: flex;
  gap: 2px;
  align-items: center;
  justify-content: space-between;

  a {
    color: rgba(0, 0, 0, 0.8);
    text-decoration: none;
  }
`;

const LegendExpandButton = ({ isVisible, setLegendShown }) => (
  <IconContainer className={MAP_LEGEND_CLASS} $isVisible={isVisible}>
    {isVisible && (
      <Tooltip title="Show climbing legend" enterDelay={1000}>
        <StyledIconButton
          size="small"
          edge="end"
          color="inherit"
          onClick={() => {
            setLegendShown(true);
          }}
        >
          <KeyboardArrowUpIcon fontSize="small" />
        </StyledIconButton>
      </Tooltip>
    )}
  </IconContainer>
);

export const MapFooter = () => {
  const { activeLayers } = useMapStateContext();
  const isMobileMode = useMobileMode();
  const { featureShown } = useFeatureContext();
  const hasClimbingLayer = activeLayers.includes('climbing');
  const hasLegend = isMobileMode && featureShown ? false : hasClimbingLayer;
  const [legendShown, setLegendShown] = usePersistedState<boolean>(
    'isLegendVisible',
    false,
  );
  const isClient = useIsClient();

  if (!isClient) {
    // TODO find a way how to render this in SSR (keep layer in cookies?)
    return null;
  }

  return (
    <FooterStack>
      {hasLegend && (
        <div className={MAP_LEGEND_CLASS}>
          <ClimbingLegend
            isVisible={legendShown}
            setLegendShown={setLegendShown}
          />
        </div>
      )}
      <ChromePill className={MAP_ATTRIBUTION_CLASS}>
        <Wrapper>
          <AttributionLinks />

          {hasLegend && (
            <LegendExpandButton
              isVisible={!legendShown}
              setLegendShown={setLegendShown}
            />
          )}
        </Wrapper>
      </ChromePill>
    </FooterStack>
  );
};
