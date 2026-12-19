import { useEditContext } from './context/EditContext';
import { EditDialogTitle } from './EditDialogTitle';
import { SuccessContent } from './SuccessContent';
import { EditContent } from './EditContent/EditContent';
import React from 'react';
import { EditDialogLoadingBody } from './EditDialogLoading';

// fresh OSM data are being fetched – show what is already known meanwhile
export const EditDialogLoadingSkeleton = () => (
  <>
    <EditDialogTitle />
    <EditDialogLoadingBody />
  </>
);

export const EditDialogContent = () => {
  const { successInfo } = useEditContext();

  return (
    <>
      <EditDialogTitle />
      {successInfo ? <SuccessContent /> : <EditContent />}
    </>
  );
};
