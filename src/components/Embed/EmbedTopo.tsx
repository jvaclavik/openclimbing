import React, { useMemo } from 'react';
import styled from '@emotion/styled';
import { CircularProgress } from '@mui/material';
import { Feature } from '../../services/types';
import {
  CragPdfSection,
  useImageDims,
} from '../FeaturePanel/Climbing/ClimbingPdfExportDialog';
import { osmToClimbingRoutes } from '../FeaturePanel/Climbing/contexts/osmToClimbingRoutes';
import { DEFAULT_PDF_OPTIONS } from '../FeaturePanel/Climbing/PdfExportSettings';
import { getCragExportPhotoPaths } from '../FeaturePanel/Climbing/utils/getCragExportPhotoPaths';

const Scroll = styled.div`
  height: 100%;
  overflow-y: auto;
  padding: 8px;
  background: #fff;
  color: #000;
`;

const PhotoSources = styled.div`
  margin-top: 12px;
  font-size: 12px;
  overflow-wrap: anywhere;
`;

const isNeverTicked = () => false;

export const EmbedTopo = ({ feature }: { feature: Feature }) => {
  const photoPaths = useMemo(
    () => getCragExportPhotoPaths(feature, osmToClimbingRoutes(feature)),
    [feature],
  );
  const { dims, loading } = useImageDims(photoPaths);

  return (
    <Scroll>
      {loading ? (
        <CircularProgress />
      ) : (
        <>
          <CragPdfSection
            feature={feature}
            dims={dims}
            isTicked={isNeverTicked}
            ticks={null}
            showHeading={false}
            options={DEFAULT_PDF_OPTIONS}
          />
          <PhotoSources>
            Wikimedia Commons:{' '}
            {photoPaths.map((photoPath, index) => (
              <React.Fragment key={photoPath}>
                {index > 0 && ', '}
                <a
                  href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(photoPath)}`}
                  target="_blank"
                  rel="noopener"
                >
                  {photoPath}
                </a>
              </React.Fragment>
            ))}
          </PhotoSources>
        </>
      )}
    </Scroll>
  );
};
